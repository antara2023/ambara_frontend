import { parseCategoryPeriod } from "~/constants/hindiZodiac";
import { serverEnv } from "./env.server";
import type { Lang } from "./types";

async function fetchJson<T>(path: string, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await fetch(`${serverEnv.apiUrl}/api/v1${path}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T } | null;
    return body?.success ? body.data ?? null : null;
  } catch {
    return null;
  }
}

export const fetchTodaySky = () => fetchJson<any>("/horoscope/today-sky");
export const fetchHoroscopeSettings = () => fetchJson<{ showYearly2027: boolean }>("/horoscope/settings");
export const fetchHoroscopesByType = (type: string, lang: Lang, zodiac?: string) => {
  const qs = new URLSearchParams({ type, lang });
  if (zodiac) qs.set("zodiac", zodiac);
  return fetchJson<any[]>(`/horoscope?${qs.toString()}`);
};

export function istDateForPeriod(type: string): Date {
  const base = parseCategoryPeriod(type)?.basePeriod || type;
  // Compute current IST wall-clock date safely
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 3600_000 + now.getTimezoneOffset() * 60_000;
  const ist = new Date(istMs);
  if (base === "horoscope-yesterday") ist.setDate(ist.getDate() - 1);
  else if (base === "horoscope-tomorrow") ist.setDate(ist.getDate() + 1);
  return ist;
}
