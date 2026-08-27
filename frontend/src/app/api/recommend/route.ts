import { NextResponse } from "next/server";
import type { MenuItem } from "@/types";

const BACKEND =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://dine-ai-backend-fhagaeh8fehkaxgt.austriaeast-01.azurewebsites.net"
    : "http://localhost:3001");
const AI_SERVICE = process.env.AI_SERVICE_URL  ?? "http://localhost:8000";

// ── Weather ────────────────────────────────────────────────────────────────────

// Hotel GPS: 7.290218, 80.638398
const HOTEL_LAT = 7.290218;
const HOTEL_LON = 80.638398;

async function getColombWeather(): Promise<string> {
  try {
    const res = await fetch(`https://wttr.in/${HOTEL_LAT},${HOTEL_LON}?format=j1`, {
      next: { revalidate: 600 },           // cache for 10 min server-side
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) throw new Error(`wttr.in ${res.status}`);
    const data = await res.json();
    const cond = data.current_condition?.[0];
    const desc = cond?.weatherDesc?.[0]?.value ?? "Partly Cloudy";
    const temp = cond?.temp_C                  ?? "28";
    return `${desc}, ${temp}°C`;
  } catch {
    return "Partly Cloudy, 28°C";           // graceful fallback
  }
}

// ── Time of day ────────────────────────────────────────────────────────────────

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h <  6) return "Late Night";
  if (h < 11) return "Morning";
  if (h < 14) return "Lunch";
  if (h < 17) return "Afternoon";
  if (h < 20) return "Evening";
  return "Night";
}

// ── Guest history ──────────────────────────────────────────────────────────────

async function getGuestHistory(token: string): Promise<string[]> {
  if (!token) return [];
  try {
    const res = await fetch(
      `${BACKEND}/api/v1/public/guest-history?token=${encodeURIComponent(token)}`,
      { cache: "no-store", signal: AbortSignal.timeout(3_000) },
    );
    if (!res.ok) return [];
    const rows: { name: string }[] = await res.json();
    return [...new Set(rows.map((r) => r.name))];
  } catch {
    return [];
  }
}

// ── Handler ────────────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const body = await req.json() as { guestToken?: string; menuItems?: MenuItem[] };
    const guestToken = body.guestToken ?? "";
    const menuItems  = body.menuItems  ?? [];

    // Fetch weather + history in parallel
    const [weather, history] = await Promise.all([
      getColombWeather(),
      getGuestHistory(guestToken),
    ]);

    const timeOfDay = getTimeOfDay();

    // ── Call Python AI service ────────────────────────────────────────────────
    // Normalise nullable DB fields so Pydantic doesn't reject them
    const safeItems = menuItems.map((m) => ({
      ...m,
      description: m.description ?? "",
      imageUrl:    m.imageUrl    ?? null,
    }));

    const aiRes = await fetch(`${AI_SERVICE}/recommend`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        menu_items:       safeItems,
        time_of_day:      timeOfDay,
        weather,
        past_order_names: history,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!aiRes.ok) {
      const detail = await aiRes.text().catch(() => "(no body)");
      throw new Error(`AI service ${aiRes.status}: ${detail}`);
    }

    const data = await aiRes.json() as {
      recommendations: { id: number; reason: string }[];
      context_summary: string;
    };

    return NextResponse.json({
      recommendations: data.recommendations ?? [],
      context: {
        weather,
        timeOfDay,
        summary: data.context_summary ?? "",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[/api/recommend]", msg);
    return NextResponse.json({ recommendations: [], context: null, _error: msg });
  }
}
