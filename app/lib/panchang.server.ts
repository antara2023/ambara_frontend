import {
  getDailyPanchang,
  getFestivalsByYear,
  getMonthlyPanchang,
  getPlaceCoordinates,
  getUpcomingFestivals,
} from "~/apis/Panchang";
import { serverEnv } from "./env.server";
export {
  POPULAR_CITIES,
  MONTH_SLUGS,
  getIstDate,
  formatDdMmYyyy,
  formatIsoDate,
  parseIsoToDate,
} from "~/utils/panchangShared";
import {
  POPULAR_CITIES,
  formatDdMmYyyy,
  formatIsoDate,
  getIstDate,
  parseIsoToDate,
} from "~/utils/panchangShared";

export const serverGetPlaceCoordinates = (place: string) => getPlaceCoordinates(place, serverEnv.apiUrl);

export const serverGetDailyPanchang = (params: { date: string; lat: number; lon: number; tz?: number; time?: string }) =>
  getDailyPanchang({ ...params, lang: "en" }, serverEnv.apiUrl);

export const serverGetMonthlyPanchang = (params: { month: number; year: number; lat: number; lon: number; tz?: number }) =>
  getMonthlyPanchang({ ...params, lang: "en" }, serverEnv.apiUrl);

export const serverGetUpcomingFestivals = () => getUpcomingFestivals(serverEnv.apiUrl);

export const serverGetFestivalsByYear = (year: number) => getFestivalsByYear(year, serverEnv.apiUrl);

export async function loadMuhuratPageData(request: Request) {
  const url = new URL(request.url);
  const cityParam = url.searchParams.get("city")?.trim() || "new-delhi";
  const dateParam = url.searchParams.get("date")?.trim();
  const parsedDate = parseIsoToDate(dateParam) || getIstDate(0);
  const isoDate = formatIsoDate(parsedDate);
  const ddMmYyyy = formatDdMmYyyy(parsedDate);
  const dateDisplay = parsedDate.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const coords = (await serverGetPlaceCoordinates(cityParam)) || {
    place: "new-delhi",
    name: "New Delhi",
    lat: 28.6139,
    lon: 77.209,
    tz: 5.5,
  };
  const dailyData = await serverGetDailyPanchang({
    date: ddMmYyyy,
    lat: coords.lat,
    lon: coords.lon,
    tz: coords.tz,
  });
  return {
    citySlug: coords.place || cityParam,
    cityLabel: coords.name || "New Delhi",
    isoDate,
    ddMmYyyy,
    dateDisplay,
    dayOfWeek: parsedDate.getDay(),
    dailyData,
    apiUrl: serverEnv.publicApiUrl,
  };
}
