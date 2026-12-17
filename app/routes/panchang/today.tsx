import { useState } from "react";
import { Link, isRouteErrorResponse, useLoaderData, useRouteError } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { getDailyPanchang, getPlaceCoordinates } from "~/apis/Panchang";
import { serverEnv } from "~/lib/env.server";
import {
  formatDdMmYyyy,
  formatIsoDate,
  getIstDate,
  serverGetDailyPanchang,
} from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { TodayPanchangView } from "~/components/panchang/TodayPanchangView";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const rawCity = params.city || url.searchParams.get("city") || "new-delhi";
  const citySlug = rawCity.toLowerCase();
  const cityLabel = citySlug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");

  const rawDate = params.date || url.searchParams.get("date");
  const istNow = getIstDate(0);
  let targetDate = istNow;
  if (rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [y, m, d] = rawDate.split("-").map(Number);
    targetDate = new Date(y, m - 1, d);
  } else if (rawDate && /^\d{2}-\d{2}-\d{4}$/.test(rawDate)) {
    const [d, m, y] = rawDate.split("-").map(Number);
    targetDate = new Date(y, m - 1, d);
  }

  const ddMmYyyy = formatDdMmYyyy(targetDate);
  const isoDate = formatIsoDate(targetDate);
  const dateDisplay = targetDate.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const coords = await (await import("~/lib/panchang.server")).serverGetPlaceCoordinates(cityLabel);
  const dailyData = await serverGetDailyPanchang({
    date: ddMmYyyy,
    lat: coords.lat,
    lon: coords.lon,
    tz: coords.tz,
  });

  return {
    dailyData,
    citySlug,
    cityLabel,
    dateDisplay,
    isoDate,
    apiUrl: serverEnv.publicApiUrl,
  };
}

export const meta: MetaFunction<typeof loader> = ({ matches }) => {
  const env = envFromMatches(matches);
  return seo({
    env,
    lang: "en",
    title: "Today's Panchang — Tithi, Nakshatra, Rahu Kaal & Muhurat | Ambara",
    description:
      "Today's Hindu Panchang with Tithi, Nakshatra, Yoga, Karana, Sunrise, Sunset, Rahu Kaal, Choghadiya, Abhijit Muhurat, and live Lagna chart for any city.",
    canonicalPath: "/panchang/today",
  });
};

export default function PanchangTodayRoute() {
  const initial = useLoaderData<typeof loader>();
  const [dailyData, setDailyData] = useState<any>(initial.dailyData);
  const [citySlug, setCitySlug] = useState(initial.citySlug);
  const [cityLabel, setCityLabel] = useState(initial.cityLabel);
  const [isoDate, setIsoDate] = useState(initial.isoDate);
  const [dateDisplay, setDateDisplay] = useState(initial.dateDisplay);
  const [coords, setCoords] = useState({ lat: 28.6139, lon: 77.209, tz: 5.5 });
  const [loading, setLoading] = useState(false);

  async function handleSelectCity(slug: string, label?: string) {
    const cleanLabel =
      label ||
      slug
        .split("-")
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
        .join(" ");
    setLoading(true);
    try {
      const geo = await getPlaceCoordinates(cleanLabel, initial.apiUrl);
      const nextCoords = {
        lat: Number(geo?.lat || 28.6139),
        lon: Number(geo?.lon || 77.209),
        tz: Number(geo?.tz || 5.5),
      };
      const [yyyy, mm, dd] = isoDate.split("-");
      const nextDaily = await getDailyPanchang(
        {
          date: `${dd}/${mm}/${yyyy}`,
          lat: nextCoords.lat,
          lon: nextCoords.lon,
          tz: nextCoords.tz,
        },
        initial.apiUrl
      );
      setCitySlug(slug);
      setCityLabel(cleanLabel);
      setCoords(nextCoords);
      if (nextDaily) setDailyData(nextDaily);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectDate(dd: string, mm: string, yyyy: string) {
    const nextIso = `${yyyy}-${mm}-${dd}`;
    const dObj = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const nextDisplay = dObj.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    setLoading(true);
    try {
      const nextDaily = await getDailyPanchang(
        {
          date: `${dd}/${mm}/${yyyy}`,
          lat: coords.lat,
          lon: coords.lon,
          tz: coords.tz,
        },
        initial.apiUrl
      );
      setIsoDate(nextIso);
      setDateDisplay(nextDisplay);
      if (nextDaily) setDailyData(nextDaily);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <TodayPanchangView
        dailyData={dailyData}
        citySlug={citySlug}
        cityLabel={cityLabel}
        dateDisplay={dateDisplay}
        isoDate={isoDate}
        apiUrl={initial.apiUrl}
        loading={loading}
        onSelectCity={handleSelectCity}
        onSelectDate={handleSelectDate}
      />
    </main>
  );
}

export function ErrorBoundary() {
  const err = useRouteError();
  const isGone = isRouteErrorResponse(err) && err.status === 410;
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <meta name="robots" content="noindex, nofollow" />
      <h1 className="font-display text-3xl font-bold text-[color:var(--ink)]">
        {isGone ? "410 — This Panchang URL Has Moved" : "Unable to Load Panchang"}
      </h1>
      <p className="mt-3 text-sm text-[color:var(--ink-muted)]">
        City and date Panchang lookups are now available directly on our main Today&apos;s Panchang page.
      </p>
      <Link
        to="/panchang/today"
        className="mt-6 inline-flex items-center rounded-full bg-[color:var(--gold)] px-6 py-2.5 text-sm font-semibold text-[#17120a]"
      >
        Go to Today&apos;s Panchang →
      </Link>
    </main>
  );
}
