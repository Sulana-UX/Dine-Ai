import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { ForecastRepository } from './forecast.repository';

interface HolidayRecord {
  date: string;
  name: string;
}
interface WeatherPoint {
  date: string;
  condition: string;
  temp_celsius: number;
}

interface SnapshotRecord {
  date: string;
  total_revenue: number;
  order_count: number;
  is_holiday: boolean;
  holiday_name: string | null;
  weather_condition: string | null;
  temp_celsius: number | null;
  is_synthetic: boolean;
}

export interface DayPrediction {
  date: string;
  predicted_revenue: number;
  lower_bound: number;
  upper_bound: number;
  is_holiday: boolean;
  holiday_name: string | null;
}

export interface PredictedItem {
  menu_item_id: number;
  menu_item_name: string;
  category: string;
  predicted_qty: number;
  confidence: 'high' | 'medium' | 'low';
}

export interface ItemForecastResult {
  target_date: string;
  predictions: PredictedItem[];
}

const COLOMBO_LAT = 6.9271;
const COLOMBO_LON = 79.8612;

@Injectable()
export class ForecastService {
  private readonly logger = new Logger(ForecastService.name);

  constructor(
    private readonly forecastRepo: ForecastRepository,
    private readonly config: ConfigService,
  ) {}

  @Cron('0 2 * * *')
  async dailyJob() {
    this.logger.log('Running daily forecast job');
    try {
      await this.captureYesterdaySnapshot();
      await this.refreshForecast();
    } catch (err) {
      this.logger.error('Daily forecast job failed', err);
    }
  }

  async getCachedForecast(): Promise<DayPrediction[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const staleAfter = new Date(Date.now() - 6 * 60 * 60 * 1000);

    const cached = await this.forecastRepo.findCachedForecast(
      today,
      staleAfter,
    );

    if (cached.length >= 7) {
      return cached.map((r) => ({
        date: r.date.toISOString().slice(0, 10),
        predicted_revenue: Number(r.predictedRevenue),
        lower_bound: Number(r.lowerBound),
        upper_bound: Number(r.upperBound),
        is_holiday: r.isHoliday,
        holiday_name: r.holidayName,
      }));
    }

    return this.refreshForecast();
  }

  async refreshForecast(): Promise<DayPrediction[]> {
    await this.backfillSnapshots();

    const snapshots = await this.getAllSnapshots();

    const year = new Date().getFullYear();
    const hols = [
      ...(await this.fetchHolidays(year)),
      ...(await this.fetchHolidays(year + 1)),
    ];

    const weather = await this.fetchWeatherForecast();

    const aiUrl = this.config.get<string>(
      'AI_SERVICE_URL',
      'http://localhost:8000',
    );
    const res = await fetch(`${aiUrl}/forecast/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snapshots,
        upcoming_holidays: hols,
        weather_forecast: weather,
        days: 7,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Python forecast service error ${res.status}: ${text}`);
    }

    const { predictions } = (await res.json()) as {
      predictions: DayPrediction[];
    };

    for (const p of predictions) {
      await this.forecastRepo.upsertForecastDay({
        date: new Date(p.date),
        predictedRevenue: p.predicted_revenue,
        lowerBound: p.lower_bound,
        upperBound: p.upper_bound,
        isHoliday: p.is_holiday,
        holidayName: p.holiday_name,
      });
    }

    return predictions;
  }

  private async captureYesterdaySnapshot(): Promise<void> {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    await this.captureSnapshotForDate(yesterday);
  }

  private async captureSnapshotForDate(date: Date): Promise<void> {
    const dateOnly = new Date(date);
    dateOnly.setHours(0, 0, 0, 0);

    const nextDay = new Date(dateOnly);
    nextDay.setDate(nextDay.getDate() + 1);

    const existing = await this.forecastRepo.findExistingSnapshot(dateOnly);
    if (existing && !existing.isSynthetic) return;

    const payments = await this.forecastRepo.findPaymentsForDate(
      dateOnly,
      nextDay,
    );

    const totalRevenue = payments.reduce((s, p) => s + Number(p.amount), 0);
    const orderCount = new Set(payments.map((p) => p.orderId)).size;

    const weather = await this.fetchCurrentWeather();

    const year = dateOnly.getFullYear();
    const hols = await this.fetchHolidays(year);
    const dateStr = dateOnly.toISOString().slice(0, 10);
    const holiday = hols.find((h) => h.date === dateStr);

    await this.forecastRepo.upsertDailySnapshot({
      date: dateOnly,
      totalRevenue,
      orderCount,
      weatherCondition: weather?.condition ?? null,
      tempCelsius: weather?.temp ?? null,
      isHoliday: !!holiday,
      holidayName: holiday?.name ?? null,
    });
  }

  private async backfillSnapshots(): Promise<void> {
    const snapDates =
      await this.forecastRepo.findAllNonSyntheticSnapshotDates();
    const captured = new Set(
      snapDates.map((s) => s.date.toISOString().slice(0, 10)),
    );

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);

    const payments = await this.forecastRepo.findCompletedPaymentsSince(cutoff);

    const days = new Set(
      payments.map((p) => p.createdAt.toISOString().slice(0, 10)),
    );

    for (const day of days) {
      if (!captured.has(day)) {
        await this.captureSnapshotForDate(new Date(day));
      }
    }
  }

  private async getAllSnapshots(): Promise<SnapshotRecord[]> {
    const rows = await this.forecastRepo.findAllSnapshots();

    const year = new Date().getFullYear();
    const hols = await this.fetchHolidays(year);
    const holSet = new Set(hols.map((h) => h.date));
    const holMap = new Map(hols.map((h) => [h.date, h.name]));

    return rows.map((r) => {
      const dateStr = r.date.toISOString().slice(0, 10);
      return {
        date: dateStr,
        total_revenue: Number(r.totalRevenue),
        order_count: r.orderCount,
        is_holiday: r.isHoliday || holSet.has(dateStr),
        holiday_name: r.holidayName ?? holMap.get(dateStr) ?? null,
        weather_condition: r.weatherCondition,
        temp_celsius: r.tempCelsius,
        is_synthetic: r.isSynthetic,
      };
    });
  }

  async getCachedItemForecast(): Promise<ItemForecastResult> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const staleAfter = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const cached = await this.forecastRepo.findCachedItemForecast(
      tomorrow,
      staleAfter,
    );

    if (cached.length > 0) {
      return {
        target_date: tomorrow.toISOString().slice(0, 10),
        predictions: cached.map((r) => ({
          menu_item_id: r.menuItemId,
          menu_item_name: r.menuItemName,
          category: r.category,
          predicted_qty: r.predictedQty,
          confidence: r.confidence as 'high' | 'medium' | 'low',
        })),
      };
    }

    return this.refreshItemForecast();
  }

  async refreshItemForecast(): Promise<ItemForecastResult> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);

    const orderItems = await this.forecastRepo.findPaidOrderItemsSince(cutoff);

    const aggMap = new Map<
      string,
      {
        menuItemId: number;
        name: string;
        category: string;
        date: string;
        quantity: number;
      }
    >();
    for (const item of orderItems) {
      const dateStr = item.placedAt.toISOString().slice(0, 10);
      const key = `${dateStr}::${item.menuItemId}`;
      const existing = aggMap.get(key);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        aggMap.set(key, {
          menuItemId: item.menuItemId,
          name: item.MenuItem.name,
          category: item.MenuItem.category,
          date: dateStr,
          quantity: item.quantity,
        });
      }
    }

    const itemHistory = [...aggMap.values()].map((r) => ({
      date: r.date,
      menu_item_id: r.menuItemId,
      menu_item_name: r.name,
      category: r.category,
      quantity: r.quantity,
    }));

    const menuItems = await this.forecastRepo.findAvailableMenuItems();

    const year = new Date().getFullYear();
    const hols = [
      ...(await this.fetchHolidays(year)),
      ...(await this.fetchHolidays(year + 1)),
    ];
    const weather = await this.fetchWeatherForecast();

    const aiUrl = this.config.get<string>(
      'AI_SERVICE_URL',
      'http://localhost:8000',
    );
    const res = await fetch(`${aiUrl}/item-forecast/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item_history: itemHistory,
        menu_items: menuItems.map((m) => ({
          id: m.id,
          name: m.name,
          category: m.category,
          is_available: m.isAvailable,
        })),
        upcoming_holidays: hols,
        weather_forecast: weather,
        target_date: tomorrowStr,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `Python item forecast service error ${res.status}: ${text}`,
      );
    }

    const result = (await res.json()) as {
      predictions: PredictedItem[];
      target_date: string;
    };

    await this.forecastRepo.deleteItemForecastsForDate(tomorrow);

    for (const p of result.predictions) {
      await this.forecastRepo.createItemForecast({
        date: tomorrow,
        menuItemId: p.menu_item_id,
        menuItemName: p.menu_item_name,
        category: p.category,
        predictedQty: p.predicted_qty,
        confidence: p.confidence,
      });
    }

    return { target_date: tomorrowStr, predictions: result.predictions };
  }

  triggerItemRetrainAsync(): void {
    this.refreshItemForecast().catch((err) => {
      this.logger.error('Background item forecast retrain failed', err);
    });
  }

  // ── External API calls ───────────────────────────────────────────────────────

  private _holidayCache = new Map<
    number,
    { fetched: Date; data: HolidayRecord[] }
  >();

  async fetchHolidays(year: number): Promise<HolidayRecord[]> {
    const cached = this._holidayCache.get(year);
    if (cached && Date.now() - cached.fetched.getTime() < 24 * 60 * 60 * 1000) {
      return cached.data;
    }

    const apiKey = this.config.get<string>('CALENDARIFIC_API_KEY');
    if (!apiKey) return [];

    try {
      const url = `https://calendarific.com/api/v2/holidays?api_key=${apiKey}&country=LK&year=${year}&type=national,religious`;
      const res = await fetch(url);
      if (!res.ok) return [];

      const json = (await res.json()) as {
        response?: { holidays?: { name: string; date: { iso: string } }[] };
      };

      const holidays: HolidayRecord[] = (json.response?.holidays ?? []).map(
        (h) => ({
          date: h.date.iso.slice(0, 10),
          name: h.name,
        }),
      );

      this._holidayCache.set(year, { fetched: new Date(), data: holidays });
      return holidays;
    } catch {
      return [];
    }
  }

  private async fetchWeatherForecast(): Promise<WeatherPoint[]> {
    const apiKey = this.config.get<string>('WEATHER_API_KEY');
    if (!apiKey) return [];

    try {
      const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${COLOMBO_LAT}&lon=${COLOMBO_LON}&appid=${apiKey}&units=metric&cnt=40`;
      const res = await fetch(url);
      if (!res.ok) return [];

      const json = (await res.json()) as {
        list?: {
          dt_txt: string;
          main: { temp: number };
          weather: { main: string }[];
        }[];
      };

      const dayMap = new Map<
        string,
        { temps: number[]; conditions: string[] }
      >();
      for (const entry of json.list ?? []) {
        const day = entry.dt_txt.slice(0, 10);
        if (!dayMap.has(day)) dayMap.set(day, { temps: [], conditions: [] });
        dayMap.get(day)!.temps.push(entry.main.temp);
        dayMap.get(day)!.conditions.push(entry.weather[0]?.main ?? 'Clear');
      }

      return [...dayMap.entries()].map(([day, { temps, conditions }]) => {
        const avgTemp = temps.reduce((s, t) => s + t, 0) / temps.length;
        const freq = conditions.reduce<Record<string, number>>((acc, c) => {
          acc[c] = (acc[c] ?? 0) + 1;
          return acc;
        }, {});
        const topCond = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
        return {
          date: day,
          condition: topCond,
          temp_celsius: Math.round(avgTemp * 10) / 10,
        };
      });
    } catch {
      return [];
    }
  }

  private async fetchCurrentWeather(): Promise<{
    condition: string;
    temp: number;
  } | null> {
    const apiKey = this.config.get<string>('WEATHER_API_KEY');
    if (!apiKey) return null;

    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${COLOMBO_LAT}&lon=${COLOMBO_LON}&appid=${apiKey}&units=metric`;
      const res = await fetch(url);
      if (!res.ok) return null;

      const json = (await res.json()) as {
        main?: { temp: number };
        weather?: { main: string }[];
      };

      return {
        condition: json.weather?.[0]?.main ?? 'Clear',
        temp: json.main?.temp ?? 29,
      };
    } catch {
      return null;
    }
  }
}
