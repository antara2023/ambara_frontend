import { useLoaderData } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { loadMuhuratPageData } from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { calculateAbhijitMuhurat } from "~/utils/muhuratCalculators";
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
    title: `Abhijit Muhurat Today in ${city} (${dateStr}) — Brahma & Vijaya Muhurat | Ambara`,
    description: `Check today's Abhijit Muhurat, Brahma Muhurat, and Vijaya Muhurat timings for ${city} on ${dateStr}.`,
    canonicalPath: "/panchang/abhijit-muhurat",
  });
};

export default function AbhijitMuhuratRoute() {
  const { citySlug, cityLabel, isoDate, dateDisplay, dailyData, apiUrl } =
    useLoaderData<typeof loader>();
  const r = dailyData?.response || dailyData || {};
  const adv = r?.advanced_details || {};
  const sunrise = adv?.sun_rise || "06:15 AM";
  const sunset = adv?.sun_set || "06:15 PM";
  const calc = calculateAbhijitMuhurat(sunrise, sunset);
  const abhijitRange =
    adv?.abhijit_muhurta?.start && adv?.abhijit_muhurta?.end
      ? `${adv.abhijit_muhurta.start} – ${adv.abhijit_muhurta.end}`
      : calc.range;

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <MuhuratSubpageView
        title={`Abhijit Muhurat Today — ${cityLabel}`}
        subtitle={`Auspicious Abhijit, Brahma, and Vijaya Muhurat timings for ${dateDisplay} (Sunrise ${sunrise}, Sunset ${sunset}).`}
        breadcrumbLabel="Abhijit Muhurat"
        basePath="/panchang/abhijit-muhurat"
        citySlug={citySlug}
        cityLabel={cityLabel}
        isoDate={isoDate}
        dateDisplay={dateDisplay}
        apiUrl={apiUrl}
      >
        <div className="flex flex-col gap-4">
          <div className="panel w-full border-lagoon/50 bg-lagoon/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-lagoon/30 bg-lagoon/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-lagoon">
                Abhijit Muhurat · Most Auspicious
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{abhijitRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Midday 8th muhurta (approx. 48 minutes) ideal for starting important tasks, launches, and travel.
            </p>
          </div>
          <div className="panel w-full border-gold/50 bg-gold/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
                Brahma Muhurat · Pre-Dawn
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{calc.brahmaRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Sacred pre-dawn window (96 to 48 minutes before Sunrise) for meditation and study.
            </p>
          </div>
          <div className="panel w-full p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-full border border-fg/15 bg-ink/50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
                Vijaya Muhurat · Victory
              </span>
              <div className="font-display text-xl font-extrabold text-star sm:text-2xl">{calc.vijayRange}</div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-mist">
              Afternoon auspicious muhurta favored for decisive action and victory.
            </p>
          </div>
        </div>
      </MuhuratSubpageView>
    </main>
  );
}
