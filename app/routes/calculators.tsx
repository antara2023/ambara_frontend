import type { Route } from "./+types/calculators";
import { fetchCalculatorList, fetchMatchingList } from "~/lib/api.server";
import { translate, useT } from "~/lib/i18n";
import { langFromRequest, useLang } from "~/lib/lang";
import { envFromMatches, seo } from "~/lib/seo";
import { Breadcrumb } from "~/components/ui/Breadcrumb";
import { Hub } from "~/components/calc/Hub";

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
  const title = lang === "hi" ? "वैदिक ज्योतिष कैलकुलेटर — कुंडली, दोष, दशा" : "Vedic Astrology Calculators — Kundli, Dosha & Dasha Tools";
  const description = translate(lang, "heroText");
  const url = `${env?.siteUrl || ""}${lang === "hi" ? "/hi" : ""}/calculators`;
  return seo({
    env,
    lang,
    path: "/calculators",
    title,
    description,
    jsonLd: [
      { "@type": "CollectionPage", name: title, description, url, inLanguage: lang },
    ],
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      { name: translate(lang, "allCalculatorsTitle"), path: "/calculators" },
    ],
  });
};

export default function Calculators({ loaderData }: Route.ComponentProps) {
  const t = useT();
  const lang = useLang();
  return (
    <>
      {/* Title and subtitle on the left, the search box on the right (stacked on small screens) */}
      <Hub
        list={loaderData.list}
        matching={loaderData.matching}
        lang={lang}
        header={
          <div className="text-center lg:min-w-0 lg:flex-1 lg:text-left">
            <Breadcrumb className="mb-3 flex justify-center sm:mb-5 lg:justify-start" items={[{ label: t("navCalculators") }]} />
            <h1 className="font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-star sm:text-5xl sm:leading-[1.1]">{lang === "hi" ? "सभी वैदिक ज्योतिष कैलकुलेटर" : "All Vedic Astrology Calculators"}</h1>
            <p className="mx-auto mt-2 max-w-2xl text-base leading-relaxed text-mist sm:mt-4 sm:text-lg lg:mx-0">{t("heroText")}</p>
          </div>
        }
      />
    </>
  );
}
