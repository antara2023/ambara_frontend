import type { Route } from "./+types/home";
import { fetchCalculatorList, fetchMatchingList } from "~/lib/api.server";
import { serverEnv } from "~/lib/env.server";
import { fetchHoroscopeSettings, fetchTodaySky } from "~/lib/horoscope.server";
import { translate } from "~/lib/i18n";
import { langFromRequest, useLang } from "~/lib/lang";
import { envFromMatches, seo } from "~/lib/seo";
import { PopHome } from "~/components/home/PopHome";

export const headers: Route.HeadersFunction = () => ({
  // Always check with the server so a change saved in the admin shows on the next load (no CDN holds old copies)
  "Cache-Control": "no-cache",
});

export async function loader({ request }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const [list, matching, todaySkyData, horoscopeSettings] = await Promise.all([
    fetchCalculatorList(lang),
    fetchMatchingList(lang),
    fetchTodaySky(),
    fetchHoroscopeSettings(),
  ]);
  return {
    lang,
    list,
    matching,
    todaySkyData,
    showYearly2027: horoscopeSettings?.showYearly2027 ?? true,
    apiUrl: serverEnv.publicApiUrl,
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  const env = envFromMatches(matches);
  const lang = loaderData?.lang ?? "en";
  const title = lang === "hi" ? "Ambara — मुफ़्त वैदिक ज्योतिष कैलकुलेटर" : "Ambara — Free Vedic Astrology Calculators";
  const description = translate(lang, "heroText");
  const siteUrl = `${env?.siteUrl || ""}/`;
  return seo({
    env,
    lang,
    path: "/",
    title,
    description,
    jsonLd: [
      { "@type": "WebSite", name: title, description, url: siteUrl, inLanguage: ["en", "hi"] },
      { "@type": "Organization", name: "Ambara", description, url: siteUrl, logo: `${env?.siteUrl || ""}/og/default.png` },
    ],
  });
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const lang = useLang();
  return (
    <PopHome
      list={loaderData.list}
      matching={loaderData.matching}
      lang={lang}
      todaySkyData={loaderData.todaySkyData}
      apiUrl={loaderData.apiUrl}
      showYearly2027={loaderData.showYearly2027}
    />
  );
}
