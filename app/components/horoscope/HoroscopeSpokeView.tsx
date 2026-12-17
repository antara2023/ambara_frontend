import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Briefcase, ChevronRight, Heart, HeartHandshake, ShieldPlus, Sparkles, Wallet } from "lucide-react";
import {
  PERIOD_LABELS,
  categoryPeriodSlug,
  parseCategoryPeriod,
  type EnZodiac,
  type HoroscopeCategoryKey,
} from "~/constants/hindiZodiac";
import { ENGLISH_SIGN_METAS, getEnglishDailyHoroscopeMaster, resolveColorHex } from "~/utils/englishHoroscopeEngine";
import { getDailyHoroscopeMaster } from "~/utils/vedicHoroscopeEngine";
import { withLang } from "~/lib/lang";
import type { Lang } from "~/lib/types";
import { HoroscopeByline, PeriodNavPills, TonePill, horoscopeHubPath, horoscopeSpokePath } from "./HoroscopeShared";
import { HoroscopeCategorySpokeView } from "./HoroscopeCategorySpokeView";

function formatHoroscopeParagraphs(raw: string): string[] {
  const normalized = (raw || "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  const explicitParas = normalized
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s*\n+\s*/g, " ").replace(/\s{2,}/g, " ").trim())
    .filter(Boolean);
  if (explicitParas.length > 1) return explicitParas;

  const singlePara = explicitParas[0] || normalized.replace(/\s*\n+\s*/g, " ").replace(/\s{2,}/g, " ").trim();
  const sentences = singlePara.split(/(?<=[.!?।])\s+/).filter(Boolean);
  if (sentences.length >= 6) {
    const mid = Math.ceil(sentences.length / 2);
    return [sentences.slice(0, mid).join(" "), sentences.slice(mid).join(" ")];
  }
  return [singlePara];
}

function HoroscopeParagraphs({
  text,
  isOpen,
  textClass,
  marginClass = "mt-3",
}: {
  text: string;
  isOpen: boolean;
  textClass: string;
  marginClass?: string;
}) {
  const paragraphs = useMemo(() => formatHoroscopeParagraphs(text), [text]);
  if (!paragraphs.length) return null;
  if (!isOpen) {
    return <p className={`${marginClass} ${textClass} line-clamp-2`}>{paragraphs.join(" ")}</p>;
  }
  return (
    <div className={`${marginClass} space-y-3`}>
      {paragraphs.map((para, idx) => (
        <p key={idx} className={textClass}>
          {para}
        </p>
      ))}
    </div>
  );
}

export function HoroscopeSpokeView({
  lang,
  currentType,
  zodiac,
  date,
  dateDisplay,
  apiItem,
  showYearly2027 = true,
}: {
  lang: Lang;
  currentType: string;
  zodiac: EnZodiac;
  date: Date;
  dateDisplay: string;
  apiItem?: any;
  showYearly2027?: boolean;
}) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  const apiMap = useMemo(() => (apiItem ? { [zodiac]: apiItem } : {}), [apiItem, zodiac]);
  const enMaster = useMemo(() => getEnglishDailyHoroscopeMaster(date, apiMap), [date, apiMap]);
  const hiMaster = useMemo(() => getDailyHoroscopeMaster(date, apiMap), [date, apiMap]);

  const enSign = enMaster.signs.find((s) => s.slug === zodiac) || enMaster.signs[0];
  const hiSign = hiMaster.signs.find((s) => s.slug === zodiac) || hiMaster.signs[0];

  const categoryMatch = parseCategoryPeriod(currentType);
  if (categoryMatch) {
    return (
      <HoroscopeCategorySpokeView
        currentType={currentType}
        category={categoryMatch.category}
        basePeriod={categoryMatch.basePeriod}
        zodiac={zodiac}
        dateDisplay={dateDisplay}
        enSign={enSign}
      />
    );
  }

  const periodLabel = PERIOD_LABELS[currentType]?.[lang === "hi" ? "hi" : "en"] || "Horoscope";
  const isDailyPeriod =
    currentType === "horoscope-yesterday" ||
    currentType === "horoscope-today" ||
    currentType === "horoscope-tomorrow" ||
    currentType === "weekly-horoscope" ||
    currentType === "monthly-horoscope";
  const isWeekly = currentType === "weekly-horoscope";
  const clampHindiLong =
    lang === "hi" && ["weekly-horoscope", "monthly-horoscope", "horoscope-2026", "horoscope-2027"].includes(currentType);

  const sections = [
    {
      key: "love",
      icon: Heart,
      en: "Love & Relationships",
      text: enSign.love,
      score: enSign.scores?.love || 0,
      barColor: "bg-rose",
      route: "love-horoscope-today",
      tone: "text-rose",
      subs: [
        { key: "singles", label: "FOR SINGLES", text: enSign.subSections.love.singles },
        { key: "couples", label: "FOR COUPLES", text: enSign.subSections.love.couples },
      ],
    },
    {
      key: "career",
      icon: Briefcase,
      en: "Career & Work",
      text: enSign.career,
      score: enSign.scores?.career || 0,
      barColor: "bg-gold",
      route: "career-horoscope-today",
      tone: "text-gold",
      subs: [
        { key: "jobs", label: "JOBS & GROWTH", text: enSign.subSections.career.jobs },
        { key: "work", label: "WORKPLACE & DECISIONS", text: enSign.subSections.career.work },
      ],
    },
    {
      key: "finance",
      icon: Wallet,
      en: "Finance & Money",
      text: enSign.finance,
      score: enSign.scores?.money || 0,
      barColor: "bg-lagoon",
      route: "finance-horoscope-today",
      tone: "text-lagoon",
      subs: [
        { key: "money", label: "MONEY & INCOME", text: enSign.subSections.finance.money },
        { key: "savings", label: "SAVINGS & PLANNING", text: enSign.subSections.finance.savings },
      ],
    },
    {
      key: "health",
      icon: ShieldPlus,
      en: "Health & Wellness",
      text: enSign.health,
      score: enSign.scores?.health || 0,
      barColor: "bg-lagoon",
      route: "health-horoscope-today",
      tone: "text-lagoon",
      subs: [
        { key: "energy", label: "ENERGY & VITALITY", text: enSign.subSections.health.energy },
        { key: "routine", label: "ROUTINE & MINDFULNESS", text: enSign.subSections.health.routine },
      ],
    },
    {
      key: "family",
      icon: HeartHandshake,
      en: "Family & Home",
      text: enSign.family,
      score: enSign.scores?.family || 0,
      barColor: "bg-aurora",
      route: "family-horoscope-today",
      tone: "text-aurora",
      subs: [
        { key: "home", label: "HOME & HARMONY", text: enSign.subSections.family.home },
        { key: "elders", label: "ELDERS & LOVED ONES", text: enSign.subSections.family.elders },
      ],
    },
  ];

  const luckyColor = lang === "hi" ? hiSign.luckyColor : enSign.luckyColor;
  const luckyNumber = lang === "hi" ? hiSign.luckyNumber : enSign.luckyNumber;
  const colorHex = resolveColorHex(enSign.luckyColor, enSign.defaultColorHex);

  return (
    <div className="pb-16">
      {/* TopInfoSection */}
      <section className="border-b border-fg/10 bg-gradient-to-b from-night/80 to-ink py-5 sm:py-6">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-4 lg:px-5">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-haze sm:text-sm">
            <Link to={withLang(lang, "/")} className="hover:text-star">{lang === "hi" ? "होम" : "Home"}</Link>
            <ChevronRight size={14} />
            <Link to={horoscopeHubPath(lang, currentType)} className="hover:text-star">{periodLabel}</Link>
            <ChevronRight size={14} />
            <span className="text-mist" aria-current="page">{lang === "hi" ? enSign.rashiHi : enSign.name}</span>
          </nav>

          <PeriodNavPills currentType={currentType} lang={lang} showYearly2027={showYearly2027} zodiac={zodiac} />

          <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-gold/40 bg-gold/15 text-3xl text-gold">
                {enSign.glyph}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display text-3xl font-bold text-star sm:text-4xl">
                    {lang === "hi" ? `${enSign.rashiHi} ${periodLabel}` : `${enSign.name} ${periodLabel}`}
                  </h1>
                  <TonePill tone={lang === "hi" ? hiSign.toneHi : enSign.tone} lang={lang} />
                </div>
                <p className="mt-1 text-sm text-mist">
                  {enSign.rashi} · {enSign.westernDates} · {dateDisplay}
                </p>
              </div>
            </div>

            {/* SelectOtherSigns */}
            <label className="shrink-0">
              <span className="sr-only">{lang === "hi" ? "अन्य राशि चुनें" : "Switch zodiac sign"}</span>
              <select
                value={zodiac}
                onChange={(e) => navigate(horoscopeSpokePath(lang, currentType, e.target.value as EnZodiac))}
                className="field !py-2 text-sm"
              >
                {ENGLISH_SIGN_METAS.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.glyph} {lang === "hi" ? `${m.rashiHi} (${m.name})` : m.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <HoroscopeByline dateDisplay={dateDisplay} lang={lang} />
        </div>
      </section>

      {/* ContentDetail */}
      <main className="mx-auto mt-5 max-w-[1440px] space-y-5 px-3 sm:px-4 lg:px-5">
        {/* Overview card */}
        <section className={`panel p-6 sm:p-8 ${isWeekly ? "border-gold/40" : ""}`}>
          <h2 className="font-display text-2xl font-semibold text-star">
            {isWeekly
              ? lang === "hi"
                ? "साप्ताहिक सारांश"
                : "Weekly Overview"
              : lang === "hi"
                ? "मुख्य राशिफल सारांश"
                : "Overview"}
          </h2>
          <HoroscopeParagraphs
            text={lang === "hi" ? hiSign.overview : enSign.overview}
            isOpen={Boolean(expanded.overview)}
            textClass="text-base leading-relaxed text-mist text-pretty"
          />
          {(lang === "hi" ? hiSign.overview : enSign.overview).length > 110 && (
            <button
              type="button"
              onClick={() => toggleSection("overview")}
              className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold hover:underline"
            >
              <span>{expanded.overview ? (lang === "hi" ? "कम दिखाएं" : "Show less") : lang === "hi" ? "और पढ़ें" : "Read more"}</span>
              <ArrowRight size={13} />
            </button>
          )}

          <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-fg/10 bg-fg/5 px-3.5 py-1.5 text-star">
              <span className="text-haze">{lang === "hi" ? "शुभ अंक" : "Lucky Number"}:</span>
              <span className="text-gold">{luckyNumber || "—"}</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-fg/10 bg-fg/5 px-3.5 py-1.5 text-star">
              <span className="text-haze">{lang === "hi" ? "शुभ रंग" : "Lucky Colour"}:</span>
              {luckyColor && <span className="h-3 w-3 rounded-full border border-fg/30" style={{ backgroundColor: colorHex }} />}
              <span>{luckyColor || "—"}</span>
            </span>
          </div>
        </section>

        {/* Category Breakdown Cards */}
        {sections.some((s) => Boolean(s.text) || s.subs.some((sub) => Boolean(sub.text))) && (
          <section className="space-y-5">
            {sections
              .filter((sec) => Boolean(sec.text) || sec.subs.some((sub) => Boolean(sub.text)))
              .map((sec) => {
                const Icon = sec.icon;
                const isOpen = Boolean(expanded[sec.key]);
                const activeSubs = sec.subs.filter((sub) => Boolean(sub.text));
                const catHref = horoscopeSpokePath(
                  "en",
                  categoryPeriodSlug(sec.key as HoroscopeCategoryKey, currentType),
                  zodiac,
                );
                return (
                  <div
                    key={sec.key}
                    className={`panel flex flex-col justify-between p-6 ${isDailyPeriod ? "relative transition hover:border-gold/50" : ""}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Icon size={18} className={sec.tone} />
                          <h2 className="font-display text-xl font-semibold text-star">
                            {isDailyPeriod ? (
                              <Link to={catHref} className="hover:text-gold after:absolute after:inset-0">
                                {sec.en}
                              </Link>
                            ) : (
                              sec.en
                            )}
                          </h2>
                        </div>
                        {sec.score > 0 && (
                          <span className="text-xs font-bold text-gold">{sec.score}%</span>
                        )}
                      </div>
                      {sec.score > 0 && (
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
                          <div className={`h-full rounded-full ${sec.barColor}`} style={{ width: `${Math.min(100, Math.max(10, sec.score))}%` }} />
                        </div>
                      )}

                      {activeSubs.length > 0 ? (
                        <div className="mt-4 space-y-3">
                          {activeSubs.map((sub) => {
                            const subKey = `${sec.key}:${sub.key}`;
                            const subOpen = !isDailyPeriod && Boolean(expanded[subKey]);
                            return (
                              <div key={sub.key} className="rounded-xl border border-fg/10 bg-ink/40 p-4">
                                <p className={`text-[0.7rem] font-extrabold uppercase tracking-wider ${sec.tone}`}>
                                  {sub.label}
                                </p>
                                <HoroscopeParagraphs
                                  text={sub.text}
                                  isOpen={subOpen}
                                  textClass="text-sm leading-relaxed text-mist text-pretty"
                                  marginClass="mt-2"
                                />
                                {sub.text.length > 90 && (
                                  isDailyPeriod ? (
                                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold">
                                      <span>Read more</span>
                                      <ArrowRight size={13} />
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => toggleSection(subKey)}
                                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold hover:underline"
                                    >
                                      <span>{subOpen ? "Show less" : "Read more"}</span>
                                      <ArrowRight size={13} />
                                    </button>
                                  )
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <>
                          <HoroscopeParagraphs
                            text={sec.text}
                            isOpen={!isDailyPeriod && isOpen}
                            textClass="text-sm leading-relaxed text-mist text-pretty"
                          />
                          {sec.text.length > 90 && (
                            isDailyPeriod ? (
                              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-gold">
                                <span>Read more</span>
                                <ArrowRight size={13} />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleSection(sec.key)}
                                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-gold hover:underline"
                              >
                                <span>{isOpen ? "Show less" : "Read more"}</span>
                                <ArrowRight size={13} />
                              </button>
                            )
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
          </section>
        )}

        {/* Remedies / Upay */}
        {(lang === "hi" ? hiSign.upay : enSign.remedies) && (
          <section className="panel border-aurora/30 p-6">
            <div className="flex items-center gap-2 text-aurora">
              <Sparkles size={18} />
              <h2 className="font-display text-xl font-semibold text-star">{lang === "hi" ? "आज का उपाय" : "Vedic Remedy & Guidance"}</h2>
            </div>
            <HoroscopeParagraphs
              text={lang === "hi" ? hiSign.upay : enSign.remedies}
              isOpen={Boolean(expanded.remedies)}
              textClass="text-sm leading-relaxed text-mist text-pretty"
              marginClass="mt-2"
            />
            {(lang === "hi" ? hiSign.upay : enSign.remedies).length > 90 && (
              <button
                type="button"
                onClick={() => toggleSection("remedies")}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold hover:underline"
              >
                <span>{expanded.remedies ? (lang === "hi" ? "कम दिखाएं" : "Show less") : lang === "hi" ? "और पढ़ें" : "Read more"}</span>
                <ArrowRight size={13} />
              </button>
            )}
          </section>
        )}

        {/* ReadForOtherSigns */}
        <section className="pt-4">
          <h2 className="mb-4 font-display text-2xl font-semibold text-star">
            {lang === "hi" ? "अन्य राशियों का राशिफल पढ़ें" : "Read for Other Zodiac Signs"}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {ENGLISH_SIGN_METAS.filter((m) => m.slug !== zodiac).map((m) => (
              <Link
                key={m.slug}
                to={horoscopeSpokePath(lang, currentType, m.slug)}
                className="panel flex items-center gap-2 px-3 py-2.5 text-xs font-semibold text-mist hover:border-gold/50 hover:text-star"
              >
                <span className="text-base text-gold">{m.glyph}</span>
                <span>{lang === "hi" ? m.rashiHi : m.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="pt-2">
          <Link to={withLang(lang, "/lumi")} className="btn-primary">
            <Sparkles size={15} />
            <span>{lang === "hi" ? "Lumi से व्यक्तिगत सलाह लें" : "Ask Lumi (AI Astrologer)"}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
