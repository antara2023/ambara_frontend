import { data } from "react-router";
import type { Route } from "./+types/horoscope-spoke";
import {
  getPeriodLabel,
  normalizeEnPeriod,
  normalizeEnZodiac,
} from "~/constants/hindiZodiac";
import { ENGLISH_SIGN_METAS } from "~/utils/englishHoroscopeEngine";
import {
  fetchHoroscopeSettings,
  fetchHoroscopesByType,
  istDateForPeriod,
} from "~/lib/horoscope.server";
import type { Lang } from "~/lib/types";
import { envFromMatches, seo } from "~/lib/seo";
import { HoroscopeSpokeView } from "~/components/horoscope/HoroscopeSpokeView";

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
});

export async function loader({ params }: Route.LoaderArgs) {
  const lang: Lang = "en";
  const enPeriod = normalizeEnPeriod(params.type || "");
  const enZodiac = normalizeEnZodiac(params.zodiac || "");
  if (!enPeriod || !enZodiac) throw data({ message: "Not found" }, { status: 404 });

  const [settings, apiItems] = await Promise.all([
    fetchHoroscopeSettings(),
    fetchHoroscopesByType(enPeriod, lang, enZodiac),
  ]);

  const showYearly2027 = settings?.showYearly2027 ?? true;
  if (enPeriod === "horoscope-2027" && !showYearly2027) {
    throw data({ message: "Horoscope 2027 is not active yet" }, { status: 404 });
  }

  const date = istDateForPeriod(enPeriod);
  const weekday = date.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-US", { weekday: "long" });
  const dateDisplay = date.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const enPath = `/horoscope/${enPeriod}/${enZodiac}`;

  return {
    lang,
    enPeriod,
    enZodiac,
    dateIso: date.toISOString(),
    weekday,
    dateDisplay,
    apiItem: apiItems?.[0] ?? null,
    showYearly2027,
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  if (!loaderData) return [{ title: "Ambara Horoscope" }];
  const env = envFromMatches(matches);
  const site = env?.siteUrl || "";
  const { lang, enPeriod, enZodiac, weekday, dateDisplay, dateIso } = loaderData;
  const signMeta = ENGLISH_SIGN_METAS.find((m) => m.slug === enZodiac) || ENGLISH_SIGN_METAS[0];
  const periodLabel = getPeriodLabel(enPeriod, "en");
  const showDate = enPeriod === "horoscope-today" || enPeriod === "horoscope-tomorrow";

  const title =
    lang === "hi"
      ? `${signMeta.rashiHi} ${periodLabel}${showDate ? ` (${dateDisplay})` : ""} | Ambara`
      : `${signMeta.name} ${periodLabel}${showDate ? `, ${weekday} ${dateDisplay}` : ""} | Ambara`;

  const description =
    lang === "hi"
      ? `${signMeta.rashiHi} (${signMeta.name}) के लिए ${periodLabel}: प्रेम, करियर, धन, स्वास्थ्य, शुभ अंक, रंग और वैदिक उपाय।`
      : `${signMeta.name} (${signMeta.rashi}) ${periodLabel} on Ambara: love, career, finance, health, lucky number, colour, and Vedic remedies.`;

  const enPath = `/horoscope/${enPeriod}/${enZodiac}`;
  const pageUrl = `${site}${enPath}`;

  const descriptors = seo({
    env,
    lang,
    path: enPath,
    title,
    description,
    jsonLd: [
      {
        "@type": "WebPage",
        name: title,
        description,
        url: pageUrl,
        datePublished: dateIso,
        dateModified: dateIso,
        inLanguage: lang,
        author: { "@type": "Organization", name: "Ambara Astrology Desk" },
        reviewedBy: { "@type": "Organization", name: "Ambara Vedic Astrologer Panel" },
        lastReviewed: dateIso.slice(0, 10),
        publisher: { "@type": "Organization", name: "Ambara", url: site },
      },
    ],
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      { name: periodLabel, path: `/horoscope/${enPeriod}` },
      { name: signMeta.name, path: enPath },
    ],
  });

  descriptors.push({ tagName: "link", rel: "alternate", hrefLang: "en-IN", href: `${site}${enPath}` });

  return descriptors;
};

export default function HoroscopeSpokeRoute({ loaderData }: Route.ComponentProps) {
  const { lang, enPeriod, enZodiac, dateIso, dateDisplay, apiItem, showYearly2027 } = loaderData;
  return (
    <HoroscopeSpokeView
      key={`${enPeriod}:${enZodiac}`}
      lang={lang}
      currentType={enPeriod}
      zodiac={enZodiac}
      date={new Date(dateIso)}
      dateDisplay={dateDisplay}
      apiItem={apiItem}
      showYearly2027={showYearly2027}
    />
  );
}
