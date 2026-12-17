export type PlaceCoords = {
  place: string;
  name: string;
  lat: number;
  lon: number;
  tz: number;
};

async function fetchApi<T>(path: string, apiBase: string, timeoutMs = 8000): Promise<T | null> {
  const base = apiBase.replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/api/v1${path}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as { success?: boolean; data?: T } | null;
    return json?.success ? json.data ?? null : null;
  } catch {
    return null;
  }
}

export const getPlaceCoordinates = (place: string, apiBase: string) =>
  fetchApi<PlaceCoords>(`/panchang/place-coordinates/${encodeURIComponent(place)}`, apiBase);

export const getDailyPanchang = (
  params: { date: string; lat: number; lon: number; tz?: number; time?: string; lang?: string },
  apiBase: string,
) => {
  const qs = new URLSearchParams({
    date: params.date,
    lat: String(params.lat),
    lon: String(params.lon),
    tz: String(params.tz ?? 5.5),
    time: params.time || "06:00",
    lang: params.lang || "en",
  });
  return fetchApi<any>(`/panchang/daily?${qs.toString()}`, apiBase);
};

export const getMonthlyPanchang = (
  params: { month: number; year: number; lat: number; lon: number; tz?: number; lang?: string },
  apiBase: string,
) => {
  const qs = new URLSearchParams({
    month: String(params.month),
    year: String(params.year),
    lat: String(params.lat),
    lon: String(params.lon),
    tz: String(params.tz ?? 5.5),
    lang: params.lang || "en",
  });
  return fetchApi<any[]>(`/panchang/monthly?${qs.toString()}`, apiBase);
};

export const getUpcomingFestivals = (apiBase: string) =>
  fetchApi<any[]>("/panchang/festivals/upcoming", apiBase);

export const getFestivalsByYear = (year: number, apiBase: string) =>
  fetchApi<{ year: number; total: number; festivals: any[]; groupedByMonth: Record<string, any[]> }>(
    `/panchang/year?year=${encodeURIComponent(String(year))}`,
    apiBase,
  );

export const reverseGeocodeCity = (lat: number, lon: number, apiBase: string) =>
  fetchApi<{ city: string; slug: string; lat: number; lon: number }>(
    `/panchang/reverse-geocode?lat=${lat}&lon=${lon}`,
    apiBase,
  );

export const getLocationSuggestions = (query: string, apiBase: string) =>
  fetchApi<Array<{ label: string; lat: number; lon: number }>>(
    `/places?q=${encodeURIComponent(query)}`,
    apiBase,
  );
