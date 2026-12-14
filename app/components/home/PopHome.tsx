// Home page in the "pop" design (bold borders, offset shadows, pastel category colours). Light and dark versions
// follow the site theme toggle; all styles are scoped to `.pop` in app.css so other pages are unchanged.
// Calculators, titles and links come from the database (catalog.ts / western.ts), exactly as on /calculators.
import { useMemo } from "react";
import { Link } from "react-router";
import { Globe2, Sparkles, Star } from "lucide-react";
import { buildDocHub } from "~/lib/docCatalog";
import { useT } from "~/lib/i18n";
import { withLang } from "~/lib/lang";
import type { CalculatorListItem, Lang } from "~/lib/types";
import { ColorCard } from "~/components/calc/Cards";
import { CalculatorForm } from "~/components/form/CalculatorForm";
import { HomeHoroscopeSection } from "~/components/horoscope/HomeHoroscopeSection";
import { LumiLauncher } from "~/components/lumi/LumiLauncher";

export function PopHome({
  list,
  matching,
  lang,
  todaySkyData,
  apiUrl = "",
  showYearly2027 = true,
}: {
  list: CalculatorListItem[];
  matching?: CalculatorListItem[];
  lang: Lang;
  todaySkyData?: any;
  apiUrl?: string;
  showYearly2027?: boolean;
}) {
  const t = useT();
  const hub = useMemo(() => buildDocHub(list, lang, matching), [list, lang, matching]);
  const total = hub.categories.reduce((n, c) => n + c.items.length, 0);

  // Hero form: the Birth Chart calculator (Nakshatra on Hindi pages, where the Western calculators are not available yet)
  const heroCalc =
    list.find((c) => c.calculatorId === "birth-chart-calculator") || list.find((c) => c.calculatorId === "nakshatra-calculator") || list[0];
  const heroType = heroCalc?.calculatorId === "birth-chart-calculator" ? "birthChart" : undefined;

  return (
    <div className="pop-home">
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-start gap-4 px-4 pb-8 pt-4 sm:gap-10 sm:px-6 sm:pt-10 md:pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:px-8 lg:pt-14">
        <div className="lg:sticky lg:top-28 lg:self-start lg:pt-4">
          <div className="hidden flex-wrap gap-2 sm:flex">
            <span className="pop-pill inline-flex items-center gap-1.5" style={{ background: "#ffd66b" }}>
              <Star size={14} aria-hidden />
              {t("homeBadgeCount").replace("{n}", String(total))}
            </span>
            <span className="pop-pill inline-flex items-center gap-1.5" style={{ background: "#c8f0d8" }}>
              <Globe2 size={14} aria-hidden />
              {t("homeBadgeSystems")}
            </span>
            <span className="pop-pill inline-flex items-center gap-1.5" style={{ background: "#ffc9dc" }}>
              <Sparkles size={14} aria-hidden />
              {t("homeBadgeFree")}
            </span>
          </div>
          <h1 className="pop-h1 sm:mt-6">
            {/* The words people search for, above the tagline and part of the same heading */}
            <span className="pop-mono mb-3 block !text-sm !leading-snug !tracking-normal">
              {lang === "hi" ? "मुफ़्त वैदिक ज्योतिष कैलकुलेटर: कुंडली, दशा और गुण मिलान" : "Free Vedic Astrology Calculators: Kundli, Dasha & Matching"}
            </span>
            {lang === "hi" ? (
              t("heroTitle")
            ) : (
              <>
                {/* drawn above the highlight below, so the tails of letters like "y" are never covered */}
                <span className="relative z-[1]">your chart,</span>
                <br />
                <span className="pop-mark">read with care.</span>
              </>
            )}
          </h1>
          <p className="mt-4 hidden max-w-xl text-base font-medium leading-relaxed text-mist sm:mt-6 sm:block sm:text-lg lg:text-[1.2rem]">{t("heroText")}</p>
        </div>
        {heroCalc && (
          <div id="chart" className="pop-form w-full justify-self-center sm:max-w-[36rem] lg:justify-self-end">
            <CalculatorForm slug={heroCalc.slug} lang={lang} customFields={[]} calculatorType={heroType} heading={heroType ? t("homeFormTitle") : undefined} />
          </div>
        )}
      </section>

      {/* Most popular: what the admin ticked (see buildDocHub), each in its category's colour */}
      {hub.popular.length > 0 && (
        <section aria-labelledby="popular" className="mx-auto mt-10 max-w-7xl px-4 pb-6 sm:mt-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 id="popular" className="pop-h2 capitalize">
              {t("sectionPopular").toLowerCase()}
            </h2>
            <Link to={withLang(lang, "/calculators")} className="pop-mono underline underline-offset-4">
              {t("homeSeeAll").replace("{n}", String(total))} →
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {hub.popular.map((c) => (
              <ColorCard key={c.id} item={c} lang={lang} big />
            ))}
          </div>
        </section>
      )}

      {/* Daily Horoscope Interactive Widget */}
      <HomeHoroscopeSection
        lang={lang}
        todaySkyData={todaySkyData}
        apiUrl={apiUrl}
        showYearly2027={showYearly2027}
      />

      {/* Every calculator as a plain link, so search engines reach all of them from the home page */}
      <nav aria-labelledby="all-links" className="mx-auto mt-10 max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
        <h2 id="all-links" className="pop-h2">
          {lang === "hi" ? "सभी कैलकुलेटर" : "All calculators"}
        </h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {hub.categories.map((cat) => (
            <div key={cat.key}>
              <h3 className="font-semibold text-star">{cat.title}</h3>
              <ul className="mt-2 space-y-1.5">
                {cat.items.map((c) => (
                  <li key={c.id}>
                    <Link to={withLang(lang, c.path)} className="text-sm text-mist underline-offset-4 hover:text-star hover:underline">
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Lumi, the AI astrologer, floating bottom-right */}
      <LumiLauncher />
    </div>
  );
}
