import { useLoaderData } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { loadMuhuratPageData } from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { calculateChoghadiyas } from "~/utils/muhuratCalculators";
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
    title: `Aaj Ka Choghadiya in ${city} (${dateStr}) — Day & Night Muhurat | Ambara`,
    description: `Check Day & Night Choghadiya Muhurat for ${city} on ${dateStr}. View Amrit, Shubh, Labh, Char, Rog, Kaal, and Udveg timings.`,
    canonicalPath: "/panchang/choghadiya",
  });
};

export default function ChoghadiyaRoute() {
  const { citySlug, cityLabel, isoDate, dateDisplay, dayOfWeek, dailyData, apiUrl } =
    useLoaderData<typeof loader>();
  const r = dailyData?.response || dailyData || {};
  const adv = r?.advanced_details || {};
  const sunrise = adv?.sun_rise || "06:15 AM";
  const sunset = adv?.sun_set || "06:15 PM";
  const { day, night } = calculateChoghadiyas(sunrise, sunset, dayOfWeek);

  const renderSlotList = (title: string, items: typeof day) => (
    <section className="panel p-5">
      <h2 className="mb-3 font-display text-base font-extrabold text-star">{title}</h2>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-fg/15 bg-ink/45 px-3.5 py-2.5 text-sm"
          >
            <div>
              <span className="font-bold text-star">{item.name}</span>
              <span className="ml-2 text-xs text-mist">({item.ruler})</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold text-star">
                {item.start} – {item.end}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                  item.nature === "good"
                    ? "border-lagoon/30 bg-lagoon/15 text-lagoon"
                    : item.nature === "neutral"
                      ? "border-gold/30 bg-gold/15 text-gold"
                      : "border-rose/30 bg-rose/15 text-rose"
                }`}
              >
                {item.quality}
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
        title={`Today's Choghadiya — ${cityLabel}`}
        subtitle={`8 Day and 8 Night Choghadiya muhurats for ${dateDisplay} (Sunrise ${sunrise}, Sunset ${sunset}).`}
        breadcrumbLabel="Choghadiya"
        basePath="/panchang/choghadiya"
        citySlug={citySlug}
        cityLabel={cityLabel}
        isoDate={isoDate}
        dateDisplay={dateDisplay}
        apiUrl={apiUrl}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {renderSlotList("Day Choghadiya (Sunrise to Sunset)", day)}
          {renderSlotList("Night Choghadiya (Sunset to Next Sunrise)", night)}
        </div>
      </MuhuratSubpageView>
    </main>
  );
}
