import { NextResponse } from "next/server";
import type { MenuItem } from "@/types";

const AI_SERVICE = process.env.AI_SERVICE_URL ?? "http://localhost:8000";

const HOTEL_LAT = 7.290218;
const HOTEL_LON = 80.638398;

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h <  6) return "Late Night";
  if (h < 11) return "Morning";
  if (h < 14) return "Lunch";
  if (h < 17) return "Afternoon";
  if (h < 20) return "Evening";
  return "Night";
}

async function getWeather(): Promise<string> {
  try {
    const res = await fetch(
      `https://wttr.in/${HOTEL_LAT},${HOTEL_LON}?format=j1`,
      { next: { revalidate: 600 }, signal: AbortSignal.timeout(4_000) },
    );
    if (!res.ok) throw new Error("wttr.in failed");
    const data = await res.json();
    const cond = data.current_condition?.[0];
    const desc = cond?.weatherDesc?.[0]?.value ?? "Partly Cloudy";
    const temp = cond?.temp_C ?? "28";
    return `${desc}, ${temp}°C`;
  } catch {
    return "Partly Cloudy, 28°C";
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as {
      cartItemNames: string[];
      menuItems:     MenuItem[];
    };

    const [weather, timeOfDay] = await Promise.all([getWeather(), Promise.resolve(getTimeOfDay())]);

    const safeItems = body.menuItems.map((m) => ({
      ...m,
      description: m.description ?? "",
      imageUrl:    m.imageUrl    ?? null,
    }));

    const aiRes = await fetch(`${AI_SERVICE}/upsell`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cart_item_names: body.cartItemNames,
        menu_items:      safeItems,
        time_of_day:     timeOfDay,
        weather,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!aiRes.ok) throw new Error(`AI service ${aiRes.status}`);

    const data = await aiRes.json() as { suggestions: { id: number; reason: string }[] };
    return NextResponse.json({ suggestions: data.suggestions ?? [] });
  } catch (err) {
    console.error("[/api/upsell]", err instanceof Error ? err.message : err);
    return NextResponse.json({ suggestions: [] });
  }
}
