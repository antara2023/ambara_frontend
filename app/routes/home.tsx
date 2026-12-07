import type { Route } from "./+types/home";
import { fetchCalculatorList, fetchMatchingList } from "~/lib/api.server";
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
  const [list, matching] = await Promise.all([fetchCalculatorList(lang), fetchMatchingList(lang)]);
  return { lang, list, matching };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  const env = envFromMatches(matches);
  const lang = loaderData?.lang ?? "en";
  return seo({
    env,
    lang,
    path: "/",
    title: lang === "hi" ? "Ambara — मुफ़्त वैदिक ज्योतिष कैलकुलेटर" : "Ambara — Free Vedic Astrology Calculators",
    description: translate(lang, "heroText"),
    jsonLd: [
      { "@type": "WebSite", name: "Ambara", url: `${env?.siteUrl || ""}/`, inLanguage: ["en", "hi"] },
      { "@type": "Organization", name: "Ambara", url: `${env?.siteUrl || ""}/`, logo: `${env?.siteUrl || ""}/favicon.svg` },
    ],
  });
};

export default function Home({ loaderData }: Route.ComponentProps) {
  const lang = useLang();
  return <PopHome list={loaderData.list} matching={loaderData.matching} lang={lang} />;
}
