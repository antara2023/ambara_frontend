import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronRight } from "lucide-react";
import { PERIOD_LABELS } from "~/constants/hindiZodiac";
import { getEnglishDailyHoroscopeMaster } from "~/utils/englishHoroscopeEngine";
import { getDailyHoroscopeMaster } from "~/utils/vedicHoroscopeEngine";
import { withLang } from "~/lib/lang";
import type { Lang } from "~/lib/types";
import {
  HoroscopeByline,
  PeriodNavPills,
  TodaysSkyMenu,
  TonePill,
  horoscopeHubPath,
  horoscopeSpokePath,
  useSelectedCity,
} from "./HoroscopeShared";

const TOPIC_FIELD_MAP: Record<string, "overview" | "love" | "career" | "finance" | "health" | "family"> = {
  "horoscope-yesterday": "overview",
  "horoscope-tomorrow": "overview",
  "weekly-horoscope": "overview",
  "monthly-horoscope": "overview",
  "horoscope-2026": "overview",
  "horoscope-2027": "overview",
  "love-horoscope-today": "love",
  "career-horoscope-today": "career",
  "finance-horoscope-today": "finance",
  "health-horoscope-today": "health",
  "family-horoscope-today": "family",
};

export function AllZodiacs({
  lang,
  currentType,
  date,
  dateDisplay,
  apiItems,
  showYearly2027 = true,
}: {
  lang: Lang;
  currentType: string;
  date: Date;
  dateDisplay: string;
  apiItems?: any[];
  showYearly2027?: boolean;
}) {
  const [cityKey, setCityKey] = useSelectedCity();
  const fieldKey = TOPIC_FIELD_MAP[currentType] || "overview";
  const [activeTopic, setActiveTopic] = useState<"overview" | "love" | "career" | "finance" | "health" | "family">(fieldKey);
  const apiMap = useMemo(() => {
    const m: Record<string, any> = {};
    for (const item of apiItems || []) {
      if (item?.zodiac) m[item.zodiac] = item;
    }
    return m;
  }, [apiItems]);

  const enMaster = useMemo(() => getEnglishDailyHoroscopeMaster(date, apiMap), [date, apiMap]);
  const hiMaster = useMemo(() => getDailyHoroscopeMaster(date, apiMap), [date, apiMap]);
  const otherLang: Lang = lang === "en" ? "hi" : "en";
  const label = PERIOD_LABELS[currentType]?.[lang === "hi" ? "hi" : "en"] || "Horoscope";
  const isTopicHub = currentType.endsWith("-horoscope-today") && currentType !== "horoscope-today";

  return (
    <div className="pb-16">
      {/* Uniform Hero Band */}
      <section className="border-b border-fg/10 bg-gradient-to-b from-night/80 to-ink py-8 sm:py-12">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-4 lg:px-5">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-haze sm:text-sm">
            <Link to={withLang(lang, "/")} className="hover:text-star">
              {lang === "hi" ? "होम" : "Home"}
            </Link>
            <ChevronRight size={14} />
            <Link to={horoscopeHubPath(lang, "horoscope-today")} className="hover:text-star">
              {lang === "hi" ? "राशिफल" : "Horoscope"}
            </Link>
            <ChevronRight size={14} />
            <span className="text-mist" aria-current="page">
              {label}
            </span>
          </nav>

          <div className="space-y-3">
            <PeriodNavPills currentType={currentType} lang={lang} showYearly2027={showYearly2027} />
            <div
              className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0"
              role="tablist"
              aria-label="Horoscope categories"
            >
              {[
                { key: "overview" as const, label: "Overview" },
                { key: "love" as const, label: "Love" },
                { key: "career" as const, label: "Career" },
                { key: "finance" as const, label: "Finance" },
                { key: "health" as const, label: "Health" },
                { key: "family" as const, label: "Family" },
              ].map((tab) => {
                const active = activeTopic === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTopic(tab.key)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? "border border-aurora/60 bg-aurora/20 text-star shadow-sm"
                        : "border border-fg/15 bg-fg/5 text-mist hover:border-fg/30 hover:text-star"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <h1 className="mt-7 font-display text-3xl font-semibold leading-tight tracking-tight text-star sm:text-5xl">
            {label} {currentType === "horoscope-tomorrow" || isTopicHub ? `— ${dateDisplay}` : ""}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-mist">
            {lang === "hi"
              ? `सभी 12 राशियों के लिए ${label} — वैदिक चंद्र गोचर, शुभ अंक, रंग और जीवन के प्रमुख पहलुओं का मार्गदर्शन।`
              : `Read ${label} for all 12 zodiac signs — sidereal Vedic insights, lucky numbers, colours, and key focus areas.`}
          </p>
          <HoroscopeByline dateDisplay={dateDisplay} lang={lang} />
        </div>
      </section>

      {/* Main Content + Sticky Sidebar */}
      <section className="mx-auto mt-10 max-w-[1440px] px-3 sm:px-4 lg:px-5">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
            {enMaster.signs.map((sign, idx) => {
              const hiSign = hiMaster.signs[idx];
              const tone = sign.tone;
              const selectedKey = activeTopic === "overview" ? fieldKey : activeTopic;
              const preview = sign[selectedKey] || sign.overview;
              const cardHeading = `${sign.name} ${label}`;

              return (
                <article key={sign.slug} className="panel relative flex flex-col justify-between p-5 transition hover:border-gold/50">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/15 text-xl text-gold">
                          {sign.glyph}
                        </span>
                        <div>
                          <h2 className="font-display text-lg font-bold leading-snug text-star">
                            <Link
                              to={horoscopeSpokePath(lang, currentType, sign.slug)}
                              className="hover:text-gold after:absolute after:inset-0"
                            >
                              {cardHeading}
                            </Link>
                          </h2>
                          <p className="text-xs text-haze">
                            {lang === "hi" ? `${sign.name} · ${sign.westernDates}` : `${sign.rashi} · ${sign.vedicDates} (${sign.westernDates})`}
                          </p>
                        </div>
                      </div>
                      <TonePill tone={tone} lang={lang} />
                    </div>

                    <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-mist sm:text-sm">
                      {(preview || sign.overview).replace(/\s*\n+\s*/g, " ").trim()}
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-fg/10 bg-fg/[0.03] p-2.5 text-center text-[0.7rem]">
                      <div>
                        <p className="text-haze">{lang === "hi" ? "शुभ अंक" : "Lucky #"}</p>
                        <p className="mt-0.5 font-bold text-star">{(lang === "hi" ? hiSign.luckyNumber : sign.luckyNumber) || "—"}</p>
                      </div>
                      <div>
                        <p className="text-haze">{lang === "hi" ? "रंग" : "Colour"}</p>
                        <p className="mt-0.5 truncate font-bold text-star">{(lang === "hi" ? hiSign.luckyColor : sign.luckyColor) || "—"}</p>
                      </div>
                      <div>
                        <p className="text-haze">{lang === "hi" ? "फोकस" : "Focus"}</p>
                        <p className="mt-0.5 truncate font-bold text-aurora">{lang === "hi" ? `${sign.moonHouse}वां भाव` : `${sign.moonHouse}th House`}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-fg/10 pt-3 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 text-xs font-bold text-gold">
                      <span>View full reading</span>
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <TodaysSkyMenu
              cityKey={cityKey}
              onCityChange={setCityKey}
              date={date}
              moonSign={enMaster.moonSign}
              nakshatra={enMaster.nakshatra}
              tithi={enMaster.tithi}
              currentType={currentType}
              lang={lang}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
