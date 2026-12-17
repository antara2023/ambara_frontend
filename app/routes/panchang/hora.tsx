import { useLoaderData } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { loadMuhuratPageData } from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { calculateHoras } from "~/utils/muhuratCalculators";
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
    title: `Today's Hora Muhurat in ${city} (${dateStr}) — 24 Planetary Hours | Ambara`,
    description: `Check 24 Day & Night Planetary Hora timings in ${city} for ${dateStr}. Find Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn Hora slots.`,
    canonicalPath: "/panchang/hora",
  });
};

export default function HoraRoute() {
  const { citySlug, cityLabel, isoDate, dateDisplay, dayOfWeek, dailyData, apiUrl } =
    useLoaderData<typeof loader>();
  const r = dailyData?.response || dailyData || {};
  const adv = r?.advanced_details || {};
  const sunrise = adv?.sun_rise || "06:15 AM";
  const sunset = adv?.sun_set || "06:15 PM";
  const { day, night } = calculateHoras(sunrise, sunset, dayOfWeek);

  const renderHoraTable = (title: string, items: typeof day) => (
    <section className="panel p-5">
      <h2 className="mb-3 font-display text-base font-extrabold text-star">{title}</h2>
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={`${title}-${item.index}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-fg/15 bg-ink/45 px-3.5 py-2.5 text-sm"
          >
            <div>
              <div className="font-bold text-star">
                #{item.index} · {item.planet} Hora
              </div>
              <div className="text-xs text-mist">{item.goodFor}</div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-xs font-semibold text-star">
                {item.start} – {item.end}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  item.nature === "good"
                    ? "border-lagoon/30 bg-lagoon/15 text-lagoon"
                    : item.nature === "neutral"
                      ? "border-gold/30 bg-gold/15 text-gold"
                      : "border-rose/30 bg-rose/15 text-rose"
                }`}
              >
                {item.nature === "good" ? "Auspicious" : item.nature === "neutral" ? "Moderate" : "Caution"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <MuhuratSubpageView
        title={`Today's Hora Muhurat — ${cityLabel}`}
        subtitle={`24 Planetary Hora hours for ${dateDisplay} (Sunrise ${sunrise}, Sunset ${sunset}).`}
        breadcrumbLabel="Hora Muhurat"
        basePath="/panchang/hora"
        citySlug={citySlug}
        cityLabel={cityLabel}
        isoDate={isoDate}
        dateDisplay={dateDisplay}
        apiUrl={apiUrl}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {renderHoraTable("Day Hora (12 Slots)", day)}
          {renderHoraTable("Night Hora (12 Slots)", night)}
        </div>
      </MuhuratSubpageView>
    </main>
  );
}
