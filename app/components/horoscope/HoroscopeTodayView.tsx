import { useMemo } from "react";
import { Link } from "react-router";
import { ArrowRight, ChevronRight } from "lucide-react";
import { getEnglishDailyHoroscopeMaster } from "~/utils/englishHoroscopeEngine";
import { getDailyHoroscopeMaster } from "~/utils/vedicHoroscopeEngine";
import { getCityTimings } from "~/utils/cityAstroTimings";
import { withLang } from "~/lib/lang";
import type { Lang } from "~/lib/types";
import { Faqs } from "~/components/content/Faqs";
import {
  GocharKundliChart,
  HoroscopeByline,
  PeriodNavPills,
  TodaysSkyMenu,
  TonePill,
  TopicNavPills,
  horoscopeHubPath,
  horoscopeSpokePath,
  useSelectedCity,
} from "./HoroscopeShared";

export function HoroscopeTodayView({
  lang,
  currentType = "horoscope-today",
  date,
  dateDisplay,
  weekday,
  todaySkyData,
  apiItems,
  showYearly2027 = true,
}: {
  lang: Lang;
  currentType?: string;
  date: Date;
  dateDisplay: string;
  weekday: string;
  todaySkyData?: any;
  apiItems?: any[];
  showYearly2027?: boolean;
}) {
  const [cityKey, setCityKey] = useSelectedCity();
  const timings = useMemo(() => getCityTimings(cityKey, date), [cityKey, date]);

  const apiMap = useMemo(() => {
    const m: Record<string, any> = {};
    for (const item of apiItems || []) {
      if (item?.zodiac) m[item.zodiac] = item;
    }
    for (const s of todaySkyData?.signs || []) {
      if (s?.zodiac && !m[s.zodiac]) m[s.zodiac] = s;
    }
    return m;
  }, [apiItems, todaySkyData]);

  const enMaster = useMemo(() => getEnglishDailyHoroscopeMaster(date, apiMap), [date, apiMap]);
  const hiMaster = useMemo(() => getDailyHoroscopeMaster(date, apiMap), [date, apiMap]);
  const otherLang: Lang = lang === "en" ? "hi" : "en";

  const faqs = useMemo(() => {
    const raw = todaySkyData?.faqs;
    if (!Array.isArray(raw) || !raw.length) return [];
    return raw
      .map((f: any) => ({
        question: lang === "hi" ? f.questionHi || f.question : f.question,
        answer: lang === "hi" ? f.answerHi || f.answer : f.answer,
      }))
      .filter((f: any) => f.question && f.answer);
  }, [todaySkyData, lang]);

  const weeklyMovements: any[] = Array.isArray(todaySkyData?.weeklyMovements) ? todaySkyData.weeklyMovements : [];
  const sadeSatiRows: any[] = Array.isArray(todaySkyData?.sadeSatiTable) ? todaySkyData.sadeSatiTable : [];

  return (
    <div className="pb-16">
      {/* Hero Band */}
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
              {lang === "hi" ? "आज का राशिफल" : "Horoscope Today"}
            </span>
          </nav>

          <div className="space-y-3">
            <PeriodNavPills currentType={currentType} lang={lang} showYearly2027={showYearly2027} />
            <TopicNavPills currentType={currentType} lang={lang} />
          </div>

          <div className="mt-7 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-star sm:text-5xl">
                {lang === "hi" ? `आज का राशिफल, ${dateDisplay}` : `Horoscope Today, ${weekday}, ${dateDisplay}`}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-mist">
                {lang === "hi"
                  ? `${dateDisplay} को चंद्रमा ${enMaster.moonSign} राशि और ${enMaster.nakshatra} नक्षत्र में गोचर कर रहे हैं। आज के गोचर, शुभ अंक, रंग और सभी 12 राशियों के लिए प्रेम, करियर, धन व स्वास्थ्य का सटीक दैनिक विश्लेषण पढ़ें।`
                  : `Today (${weekday}, ${dateDisplay}), the sidereal Moon transits ${enMaster.moonSign} in ${enMaster.nakshatra} Nakshatra (${enMaster.tithi} Tithi). Explore love, career, health, and finance guidance for all 12 zodiac signs, complete with city-calibrated lucky hours and Panchang timings.`}
              </p>

              <HoroscopeByline dateDisplay={dateDisplay} lang={lang} />

              <div className="mt-5">
                <Link
                  to={withLang(lang, "/calculators/moon-sign-calculator")}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold/20"
                >
                  <span>{lang === "hi" ? "अपनी चंद्र राशि जानें" : "Find my Moon sign"}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <GocharKundliChart moonSignName={enMaster.moonSign} dateDisplay={dateDisplay} lang={lang} />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sticky Sidebar */}
      <section className="mx-auto mt-10 max-w-[1440px] px-3 sm:px-4 lg:px-5">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* 12 Zodiac Cards Grid */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
            {enMaster.signs.map((sign, idx) => {
              const hiSign = hiMaster.signs[idx];
              const luckyTime = timings.luckyTimeForSign(idx);
              const tone = lang === "hi" ? hiSign.toneHi : sign.tone;
              const lovePreview = lang === "hi" ? hiSign.love : sign.love;
              const title = lang === "hi" ? `${sign.rashiHi} आज का राशिफल` : `${sign.name} Horoscope Today`;

              return (
                <article
                  key={sign.slug}
                  className="panel relative flex flex-col justify-between p-5 transition hover:border-gold/50"
                >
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
                              {title}
                            </Link>
                          </h2>
                          <p className="text-xs text-haze">
                            {lang === "hi" ? `${sign.name} · ${sign.westernDates}` : `${sign.rashi} · ${sign.vedicDates} (${sign.westernDates})`}
                          </p>
                        </div>
                      </div>
                      <TonePill tone={tone} lang={lang} />
                    </div>

                    {/* Moon house + 12-tick bar */}
                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-[0.72rem] font-semibold text-mist">
                        <span>{lang === "hi" ? `चंद्रमा आपके ${sign.moonHouse}वें भाव में` : sign.moonHouseLabel}</span>
                        <span className="text-gold">{sign.moonHouse}/12</span>
                      </div>
                      <div className="grid grid-cols-12 gap-1" aria-hidden>
                        {Array.from({ length: 12 }, (_, hIdx) => (
                          <span
                            key={hIdx}
                            className={`h-1.5 rounded-full ${hIdx + 1 === sign.moonHouse ? "bg-gold" : hIdx < sign.moonHouse ? "bg-aurora/45" : "bg-fg/10"}`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* 2-line clickable Love preview (or overview if love not yet generated) */}
                    {(lovePreview || (lang === "hi" ? hiSign.overview : sign.overview)) && (
                      <Link
                        to={horoscopeSpokePath(lang, "love-horoscope-today", sign.slug)}
                        className="relative z-10 mt-3.5 block rounded-xl border border-fg/10 bg-ink/40 p-3 text-xs leading-relaxed text-mist transition hover:border-rose/40 hover:text-star"
                      >
                        <p className="line-clamp-2">
                          {lovePreview ? (
                            <>
                              <span className="font-bold text-rose">Love: </span>
                              <span>{lovePreview.replace(/\s*\n+\s*/g, " ").trim()}</span>
                            </>
                          ) : (
                            <span>{sign.overview.replace(/\s*\n+\s*/g, " ").trim()}</span>
                          )}
                        </p>
                      </Link>
                    )}

                    {/* 3-column Lucky row */}
                    <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border border-fg/10 bg-fg/[0.03] p-2.5 text-center text-[0.7rem]">
                      <div>
                        <p className="text-haze">{lang === "hi" ? "शुभ अंक" : "Lucky #"}</p>
                        <p className="mt-0.5 font-bold text-star">{(lang === "hi" ? hiSign.luckyNumber : sign.luckyNumber) || "—"}</p>
                      </div>
                      <div>
                        <p className="text-haze">{lang === "hi" ? "रंग" : "Colour"}</p>
                        <p className="mt-0.5 truncate font-bold text-star">{(lang === "hi" ? hiSign.luckyColor : sign.luckyColor) || "—"}</p>
                      </div>
                      <div>
                        <p className="text-haze">{lang === "hi" ? "शुभ समय" : "Time"}</p>
                        <p className="mt-0.5 truncate font-bold text-lagoon">{luckyTime}</p>
                      </div>
                    </div>
                  </div>

                  {/* Footer links */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-fg/10 pt-3 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1.5 text-xs font-bold text-gold transition group-hover:bg-gold/25">
                      <span>View full reading</span>
                      <ArrowRight size={13} />
                    </span>
                    <Link
                      to={horoscopeSpokePath(lang, "love-horoscope-today", sign.slug)}
                      className="relative z-10 text-mist hover:text-rose"
                    >
                      love today
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Sticky Right Sidebar */}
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

      {/* Lower Bands */}
      <section className="mx-auto mt-14 max-w-[1440px] space-y-8 px-3 sm:px-4 lg:px-5">
        {/* Panchang & Weekly Planetary Movements */}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="panel p-6">
            <h2 className="font-display text-2xl font-semibold text-star">
              {lang === "hi" ? "आज के आकाश में पंचांग" : "Panchang in Today's Sky"}
            </h2>
            <p className="mt-2 text-sm text-mist">
              {lang === "hi"
                ? `सूर्योदय ${timings.sunrise}, सूर्यास्त ${timings.sunset}, नक्षत्र ${enMaster.nakshatra}, तिथि ${enMaster.tithi}। राहु काल (${timings.rahuKaal}) में शुभ कार्यों से बचें।`
                : `Sunrise at ${timings.sunrise} and sunset at ${timings.sunset} (${timings.city.label}). Active Nakshatra is ${enMaster.nakshatra} with ${enMaster.tithi} Tithi.`}
            </p>
          </div>
          {weeklyMovements.length > 0 && (
            <div className="panel p-6">
              <h2 className="font-display text-2xl font-semibold text-star">
                {lang === "hi" ? "इस सप्ताह के ग्रह गोचर" : "This Week's Planetary Movements"}
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-mist">
                {weeklyMovements.map((m: any, i: number) => (
                  <li key={i}>
                    <strong className="text-star">{m.planet}: </strong>
                    <span>{lang === "hi" ? m.transitHi || m.transitEn : m.transitEn}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sade Sati & Dhaiya Watch Table (LLM-generated) */}
        <div className="panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-star">
                {lang === "hi" ? "साढ़ेसाती और ढैया स्थिति" : "Sade Sati & Dhaiya Watch"}
              </h2>
              <p className="mt-1 text-sm text-mist">
                {lang === "hi" ? "अपनी कुंडली में शनि की साढ़ेसाती की सटीक स्थिति जांचें।" : "Check Saturn's transit phase for your exact birth chart."}
              </p>
            </div>
            <Link to={withLang(lang, "/calculators/sade-sati-calculator")} className="btn-primary !text-xs">
              <span>{lang === "hi" ? "साढ़ेसाती कैलकुलेटर खोलें" : "Check Sade Sati Calculator"}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          {sadeSatiRows.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-fg/10 text-haze">
                    <th className="py-2 pr-4">{lang === "hi" ? "राशि" : "Moon Sign"}</th>
                    <th className="py-2 pr-4">{lang === "hi" ? "चरण" : "Saturn Phase"}</th>
                    <th className="py-2">{lang === "hi" ? "सलाह" : "Guidance"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-fg/5 text-mist">
                  {sadeSatiRows.map((row: any, idx: number) => (
                    <tr key={idx}>
                      <td className="py-2.5 pr-4 font-semibold text-star">{lang === "hi" ? row.signHi || row.signEn : row.signEn}</td>
                      <td className="py-2.5 pr-4">{lang === "hi" ? row.phaseHi || row.phaseEn : row.phaseEn}</td>
                      <td className="py-2.5">{lang === "hi" ? row.guidanceHi || row.guidanceEn : row.guidanceEn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Accordion FAQs (LLM-generated) */}
        {faqs.length > 0 && (
          <div className="mx-auto max-w-3xl pt-4">
            <h2 className="mb-6 text-center font-display text-2xl font-semibold text-star sm:text-3xl">
              {lang === "hi" ? "अक्सर पूछे जाने वाले प्रश्न" : "Frequently Asked Questions"}
            </h2>
            <Faqs faqs={faqs} />
          </div>
        )}
      </section>
    </div>
  );
}
