import { data } from "react-router";
import type { Route } from "./+types/horoscope-hub";
import {
  EN_ZODIACS,
  PERIOD_LABELS,
  normalizeEnPeriod,
} from "~/constants/hindiZodiac";
import {
  fetchHoroscopeSettings,
  fetchHoroscopesByType,
  fetchTodaySky,
  istDateForPeriod,
} from "~/lib/horoscope.server";
import type { Lang } from "~/lib/types";
import { envFromMatches, seo } from "~/lib/seo";
import { HoroscopeTodayView } from "~/components/horoscope/HoroscopeTodayView";
import { AllZodiacs } from "~/components/horoscope/AllZodiacs";
import { horoscopeHubPath, horoscopeSpokePath } from "~/components/horoscope/HoroscopeShared";

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
});

export async function loader({ params }: Route.LoaderArgs) {
  const lang: Lang = "en";
  const enPeriod = normalizeEnPeriod(params.type || "");
  if (!enPeriod) throw data({ message: "Not found" }, { status: 404 });

  const [settings, todaySkyData, apiItems] = await Promise.all([
    fetchHoroscopeSettings(),
    enPeriod === "horoscope-today" ? fetchTodaySky() : Promise.resolve(null),
    fetchHoroscopesByType(enPeriod, lang),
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

  const enPath = `/horoscope/${enPeriod}`;

  return {
    lang,
    enPeriod,
    dateIso: date.toISOString(),
    weekday,
    dateDisplay,
    todaySkyData,
    apiItems: apiItems || [],
    showYearly2027,
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  if (!loaderData) return [{ title: "Ambara Horoscope" }];
  const env = envFromMatches(matches);
  const site = env?.siteUrl || "";
  const { lang, enPeriod, weekday, dateDisplay, dateIso } = loaderData;
  const isToday = enPeriod === "horoscope-today";
  const isTomorrow = enPeriod === "horoscope-tomorrow";
  const label = PERIOD_LABELS[enPeriod]?.[lang === "hi" ? "hi" : "en"] || "Horoscope";

  const title = isToday
    ? lang === "hi"
      ? `आज का राशिफल, ${dateDisplay} – सभी 12 राशियों का वैदिक राशिफल | Ambara`
      : `Horoscope Today, ${weekday} ${dateDisplay} – Free Daily Vedic Predictions for All 12 Zodiac Signs | Ambara`
    : lang === "hi"
      ? `${label}${isTomorrow ? ` (${dateDisplay})` : ""} – वैदिक राशिफल | Ambara`
      : `${label}${isTomorrow ? `, ${weekday} ${dateDisplay}` : ""} – Vedic Predictions for All 12 Signs | Ambara`;

  const description = isToday
    ? lang === "hi"
      ? `${dateDisplay} का मुफ्त वैदिक राशिफल। सभी 12 राशियों के लिए प्रेम, करियर, स्वास्थ्य और धन की सटीक भविष्यवाणी।`
      : `Your free horoscope for ${weekday}, ${dateDisplay}. Love, career & health predictions for all 12 zodiac signs — updated every day at midnight.`
    : lang === "hi"
      ? `${label} के लिए सभी 12 राशियों का विस्तृत वैदिक राशिफल, शुभ अंक, रंग और उपाय।`
      : `Read ${label} for all 12 zodiac signs on Ambara — love, career, finance, health, and Vedic remedies.`;

  const enPath = `/horoscope/${enPeriod}`;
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
      {
        "@type": "ItemList",
        itemListElement: EN_ZODIACS.map((z, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${site}${horoscopeSpokePath(lang, enPeriod, z)}`,
        })),
      },
    ],
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      { name: label, path: enPath },
    ],
  });

  // Regional hreflang (en-IN) + rel="next"/"prev" for Today/Tomorrow
  descriptors.push({ tagName: "link", rel: "alternate", hrefLang: "en-IN", href: `${site}${enPath}` });
  if (isToday) {
    descriptors.push({ tagName: "link", rel: "next", href: `${site}${horoscopeHubPath(lang, "horoscope-tomorrow")}` });
  } else if (isTomorrow) {
    descriptors.push({ tagName: "link", rel: "prev", href: `${site}${horoscopeHubPath(lang, "horoscope-today")}` });
  }

  return descriptors;
};

export default function HoroscopeHubRoute({ loaderData }: Route.ComponentProps) {
  const { lang, enPeriod, dateIso, weekday, dateDisplay, todaySkyData, apiItems, showYearly2027 } = loaderData;
  const date = new Date(dateIso);

  if (enPeriod === "horoscope-today") {
    return (
      <HoroscopeTodayView
        lang={lang}
        currentType={enPeriod}
        date={date}
        dateDisplay={dateDisplay}
        weekday={weekday}
        todaySkyData={todaySkyData}
        apiItems={apiItems}
        showYearly2027={showYearly2027}
      />
    );
  }

  return (
    <AllZodiacs
      lang={lang}
      currentType={enPeriod}
      date={date}
      dateDisplay={dateDisplay}
      apiItems={apiItems}
      showYearly2027={showYearly2027}
    />
  );
}
