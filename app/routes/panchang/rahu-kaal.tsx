import { useLoaderData } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { loadMuhuratPageData } from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { calculateRahuKaal } from "~/utils/muhuratCalculators";
import { MuhuratSubpageView } from "~/components/panchang/MuhuratSubpageView";

export async function loader({ request }: LoaderFunctionArgs) {
  return loadMuhuratPageData(request);
}

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const env = envFromMatches(matches);
  const city = data?.cityLabel || "New Delhi";
  const dateStr = data?.dateDisplay || "Today";
  return seo({
    env,
    lang: "en",
    title: `Rahu Kaal Today in ${city} (${dateStr}) — Yamaganda & Gulika Timings | Ambara`,
    description: `Check accurate Rahu Kaal, Yamaganda Kaal, and Gulika Kaal timings for ${city} on ${dateStr}. Calculated from local Sunrise & Sunset.`,
    canonicalPath: "/panchang/rahu-kaal",
  });
};

export default function RahuKaalRoute() {
  const { citySlug, cityLabel, isoDate, dateDisplay, dayOfWeek, dailyData, apiUrl } =
    useLoaderData<typeof loader>();
  const r = dailyData?.response || dailyData || {};
  const adv = r?.advanced_details || {};
  const sunrise = adv?.sun_rise || "06:15 AM";
  const sunset = adv?.sun_set || "06:15 PM";
  const calc = calculateRahuKaal(sunrise, sunset, dayOfWeek);
  const rahuRange = r?.rahukaal || calc.range;
  const yamaRange = r?.yamakantaka || calc.yamaRange;
  const gulikaRange = r?.gulika || calc.gulikaRange;

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <MuhuratSubpageView
        title={`Rahu Kaal Today — ${cityLabel}`}
        subtitle={`Inauspicious Rahu Kaal, Yamaganda, and Gulika Kaal periods for ${dateDisplay} (Sunrise ${sunrise}, Sunset ${sunset}).`}
        breadcrumbLabel="Rahu Kaal"
        basePath="/panchang/rahu-kaal"
        citySlug={citySlug}
        cityLabel={cityLabel}
        isoDate={isoDate}
        dateDisplay={dateDisplay}
        apiUrl={apiUrl}
      >
        <div className="flex flex-col gap-4">
          <div className="panel w-full border-rose/50 bg-rose/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-rose/30 bg-rose/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-rose">
                Rahu Kaal · Avoid New Starts
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{rahuRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Avoid starting new ventures, agreements, or auspicious rituals during Rahu Kaal.
            </p>
          </div>
          <div className="panel w-full border-gold/50 bg-gold/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
                Yamaganda Kaal · Caution
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{yamaRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Ruled by Yama; best avoided for travel starts and major financial commitments.
            </p>
          </div>
          <div className="panel w-full p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-fg/15 bg-ink/50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
                Gulika Kaal · Saturn&apos;s Window
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{gulikaRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Ruled by Saturn&apos;s son Gulika; actions begun now tend to repeat.
            </p>
          </div>
        </div>
      </MuhuratSubpageView>
    </main>
  );
}
