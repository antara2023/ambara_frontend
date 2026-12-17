import { Link, useLoaderData, useNavigate } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Calendar, Sun } from "lucide-react";
import {
  serverGetMonthlyPanchang,
  serverGetPlaceCoordinates,
} from "~/lib/panchang.server";
import { MONTH_SLUGS, POPULAR_CITIES, getIstDate } from "~/utils/panchangShared";
import { envFromMatches, seo } from "~/lib/seo";
import { PanchangSidebarLinks } from "~/components/panchang/PanchangSidebarLinks";

export async function loader({ params }: LoaderFunctionArgs) {
  const istNow = getIstDate(0);
  const yearNum = Number(params.year) || istNow.getFullYear();
  const monthSlug = (params.month || MONTH_SLUGS[istNow.getMonth()]).toLowerCase();
  const monthIndex = Math.max(0, MONTH_SLUGS.indexOf(monthSlug as (typeof MONTH_SLUGS)[number]));
  const monthNum = monthIndex + 1;
  const citySlug = (params.city || "new-delhi").toLowerCase();
  const cityLabel =
    POPULAR_CITIES.find((c) => c.slug === citySlug)?.name ||
    citySlug
      .split("-")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");

  const coords = await serverGetPlaceCoordinates(cityLabel);
  const monthlyData = await serverGetMonthlyPanchang({
    month: monthNum,
    year: yearNum,
    lat: coords.lat,
    lon: coords.lon,
    tz: coords.tz,
  });

  const monthTitle = `${monthSlug.charAt(0).toUpperCase() + monthSlug.slice(1)} ${yearNum}`;

  return {
    year: yearNum,
    monthSlug,
    monthTitle,
    citySlug,
    cityLabel,
    days: Array.isArray(monthlyData)
      ? monthlyData
      : Array.isArray((monthlyData as any)?.response)
        ? (monthlyData as any).response
        : [],
  };
}

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const env = envFromMatches(matches);
  const monthTitle = data?.monthTitle || "Monthly";
  const city = data?.cityLabel || "New Delhi";
  const path = data?.monthSlug && data?.year && data?.citySlug
    ? `/panchang/monthly/${data.year}/${data.monthSlug}/${data.citySlug}`
    : "/panchang/monthly";
  return seo({
    env,
    lang: "en",
    title: `${monthTitle} Hindu Panchang Calendar for ${city} | Ambara`,
    description: `Monthly Vedic Panchang calendar for ${city} in ${monthTitle}: daily Tithi, Nakshatra, Ekadashi, Purnima, Amavasya, and sunrise/sunset timings.`,
    canonicalPath: path,
  });
};

export default function MonthlyPanchangRoute() {
  const { year, monthSlug, monthTitle, citySlug, cityLabel, days } =
    useLoaderData<typeof loader>();
  const navigate = useNavigate();

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-medium text-haze">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>›</span>
        <Link to="/panchang" className="hover:text-gold">Panchang</Link>
        <span>›</span>
        <span className="font-semibold text-star">Monthly Calendar</span>
      </nav>

      <header className="panel mb-6 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
              <Calendar className="h-3.5 w-3.5" /> Monthly Vedic Calendar
            </span>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold text-star sm:text-3xl">
              Monthly Panchang — {monthTitle} ({cityLabel})
            </h1>
            <p className="mt-1.5 text-sm text-mist">
              Browse daily Tithi, Nakshatra, Paksha, Sunrise, and Sunset across the month.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <select
              aria-label="Select Month"
              value={monthSlug}
              onChange={(e) => navigate(`/panchang/monthly/${year}/${e.target.value}/${citySlug}`)}
              className="rounded-xl border-2 border-fg bg-ink/70 px-3.5 py-2 text-sm font-bold text-star"
            >
              {MONTH_SLUGS.map((m) => (
                <option key={m} value={m}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </option>
              ))}
            </select>

            <select
              aria-label="Select Year"
              value={year}
              onChange={(e) => navigate(`/panchang/monthly/${e.target.value}/${monthSlug}/${citySlug}`)}
              className="rounded-xl border-2 border-fg bg-ink/70 px-3.5 py-2 text-sm font-bold text-star"
            >
              {[2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            <select
              aria-label="Select City"
              value={citySlug}
              onChange={(e) => navigate(`/panchang/monthly/${year}/${monthSlug}/${e.target.value}`)}
              className="rounded-xl border-2 border-fg bg-ink/70 px-3.5 py-2 text-sm font-bold text-star"
            >
              {POPULAR_CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {days.map((d: any, idx: number) => (
              <div
                key={`${d.date || idx}`}
                className="panel p-4 transition hover:border-gold"
              >
                <div className="flex items-center justify-between border-b border-fg/10 pb-2">
                  <span className="text-sm font-extrabold text-gold">{d.date}</span>
                  <span className="rounded-full border border-fg/15 bg-ink/50 px-2.5 py-0.5 text-[11px] font-bold text-mist">
                    {d.day}
                  </span>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-haze">Tithi</span>
                    <span className="font-bold text-star">
                      {d.tithi?.name || "—"} {d.tithi?.type ? `(${d.tithi.type})` : ""}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-haze">Nakshatra</span>
                    <span className="font-bold text-star">{d.nakshatra?.name || "—"}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-haze">
                      <Sun className="h-3 w-3 text-gold" /> Sun
                    </span>
                    <span className="font-bold text-star">
                      {d.sun_rise || "—"} / {d.sun_set || "—"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4">
          <PanchangSidebarLinks />
        </div>
      </div>
    </main>
  );
}
