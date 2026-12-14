import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  EN_TO_HI_PERIOD,
  EN_TO_HI_ZODIAC,
  MAIN_PERIODS,
  PERIOD_LABELS,
  hasDevanagari,
  type EnZodiac,
} from "~/constants/hindiZodiac";
import {
  ENGLISH_SIGN_METAS,
  getEnglishDailyHoroscopeMaster,
  resolveColorHex,
} from "~/utils/englishHoroscopeEngine";
import { getDailyHoroscopeMaster } from "~/utils/vedicHoroscopeEngine";
import { withLang } from "~/lib/lang";
import type { Lang } from "~/lib/types";

type ScoreSet = { love: number; career: number; health: number; money: number };

const PILLARS: { key: keyof ScoreSet; label: string; labelHi: string; gradient: string }[] = [
  { key: "love", label: "LOVE", labelHi: "प्रेम", gradient: "linear-gradient(90deg, #F5B7B1 0%, #E74C3C 100%)" },
  { key: "career", label: "CAREER", labelHi: "करियर", gradient: "linear-gradient(90deg, #FDEBD0 0%, #F4C542 100%)" },
  { key: "health", label: "HEALTH", labelHi: "स्वास्थ्य", gradient: "linear-gradient(90deg, #ABEBC6 0%, #2ECC71 100%)" },
  { key: "money", label: "MONEY", labelHi: "धन", gradient: "linear-gradient(90deg, #FAD7A0 0%, #F39C12 100%)" },
];

function scoreStatus(val: number, lang: Lang): string {
  if (lang === "hi") {
    if (val >= 86) return "उत्तम";
    if (val >= 76) return "मजबूत";
    if (val >= 66) return "अच्छा";
    if (val >= 54) return "सामान्य";
    return "कमज़ोर";
  }
  if (val >= 86) return "Excellent";
  if (val >= 76) return "Strong";
  if (val >= 66) return "Good";
  if (val >= 54) return "Moderate";
  return "Low";
}

function hasDistinctScores(items: Array<{ scores?: Partial<ScoreSet> }> | undefined): boolean {
  if (!items || items.length < 3) return false;
  const tuples = new Set(
    items.map((x) => `${x.scores?.love ?? ""}:${x.scores?.career ?? ""}:${x.scores?.health ?? ""}:${x.scores?.money ?? ""}`),
  );
  return tuples.size > 2;
}

export function horoscopeSpokeHref(_lang: Lang, enPeriod: string, enSign: EnZodiac): string {
  return `/horoscope/${enPeriod}/${enSign}`;
}

export function HomeHoroscopeSection({
  lang,
  todaySkyData,
  periodItemsByType,
  apiUrl,
  showYearly2027 = true,
}: {
  lang: Lang;
  todaySkyData?: any;
  periodItemsByType?: Record<string, any[]>;
  apiUrl: string;
  showYearly2027?: boolean;
}) {
  const periods = useMemo(
    () => MAIN_PERIODS.filter((p) => (p === "horoscope-2027" ? showYearly2027 : true)),
    [showYearly2027],
  );
  const [period, setPeriod] = useState<string>("horoscope-today");
  const [sign, setSign] = useState<EnZodiac>("aries");
  const [apiScores, setApiScores] = useState<Record<string, ScoreSet>>({});
  const cacheRef = useRef<Map<string, ScoreSet>>(new Map());

  const targetDate = useMemo(() => {
    const d = new Date();
    if (period === "horoscope-yesterday") d.setDate(d.getDate() - 1);
    else if (period === "horoscope-tomorrow") d.setDate(d.getDate() + 1);
    return d;
  }, [period]);

  const enMaster = useMemo(() => getEnglishDailyHoroscopeMaster(targetDate), [targetDate]);
  const hiMaster = useMemo(() => getDailyHoroscopeMaster(targetDate), [targetDate]);

  const periodItems = periodItemsByType?.[period];
  const skySigns = period === "horoscope-today" ? todaySkyData?.signs : undefined;
  const useSky = hasDistinctScores(skySigns);
  const usePeriodItems = hasDistinctScores(periodItems);

  useEffect(() => {
    if (useSky || usePeriodItems || !apiUrl) return;
    const key = `${period}:${sign}:${lang}`;
    if (cacheRef.current.has(key)) {
      setApiScores((prev) => ({ ...prev, [key]: cacheRef.current.get(key)! }));
      return;
    }
    const endpoint =
      period === "horoscope-tomorrow"
        ? `/api/v1/horoscope/tomorrow/${sign}?lang=${lang}`
        : period === "weekly-horoscope"
          ? `/api/v1/horoscope/weekly/${sign}?lang=${lang}`
          : `/api/v1/horoscope/daily-moon/${sign}?lang=${lang}`;

    const ctrl = new AbortController();
    fetch(`${apiUrl.replace(/\/+$/, "")}${endpoint}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        const s = body?.data?.scores;
        if (s && typeof s.love === "number") {
          const scoreSet: ScoreSet = {
            love: s.love,
            career: s.career ?? 75,
            health: s.health ?? 75,
            money: s.money ?? 75,
          };
          cacheRef.current.set(key, scoreSet);
          setApiScores((prev) => ({ ...prev, [key]: scoreSet }));
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [period, sign, lang, useSky, usePeriodItems, apiUrl]);

  const signMeta = ENGLISH_SIGN_METAS.find((m) => m.slug === sign) || ENGLISH_SIGN_METAS[0];
  const enSignData = enMaster.signs.find((s) => s.slug === sign) || enMaster.signs[0];
  const hiSignData = hiMaster.signs.find((s) => s.slug === sign) || hiMaster.signs[0];

  const skyMatch = skySigns?.find((s: any) => s.zodiac === sign);
  const periodMatch = periodItems?.find((s: any) => s.zodiac === sign);

  const scores: ScoreSet = useMemo(() => {
    if (useSky && skyMatch?.scores) return skyMatch.scores;
    if (usePeriodItems && periodMatch?.scores) return periodMatch.scores;
    const cached = apiScores[`${period}:${sign}:${lang}`];
    if (cached) return cached;
    return lang === "hi" ? hiSignData.scores : enSignData.scores;
  }, [useSky, skyMatch, usePeriodItems, periodMatch, apiScores, period, sign, lang, hiSignData, enSignData]);

  const insight = useMemo(() => {
    if (lang === "hi") {
      const apiText = periodMatch?.sections?.overview?.hi || skyMatch?.reading?.hi;
      return hasDevanagari(apiText) ? apiText : hiSignData.overview;
    }
    return periodMatch?.sections?.overview?.en || periodMatch?.para || skyMatch?.reading?.en || enSignData.overview;
  }, [lang, periodMatch, skyMatch, hiSignData, enSignData]);

  const luckyNumber = periodMatch?.lucky_number || skyMatch?.luckyNumber || (lang === "hi" ? hiSignData.luckyNumber : enSignData.luckyNumber);
  const luckyColor = periodMatch?.lucky_color || skyMatch?.luckyColor || (lang === "hi" ? hiSignData.luckyColor : enSignData.luckyColor);
  const colorHex = resolveColorHex(luckyColor, signMeta.defaultColorHex);
  const periodLabel = PERIOD_LABELS[period]?.[lang === "hi" ? "shortHi" : "shortEn"] || "Today";

  return (
    <section aria-labelledby="home-horoscope" className="mx-auto mt-10 max-w-7xl px-4 pb-6 sm:mt-14 sm:px-6 lg:px-8">
      {/* Header + Period Switcher */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">{lang === "hi" ? "आपका दैनिक राशिफल" : "YOUR DAILY HOROSCOPE"}</p>
          <h2 id="home-horoscope" className="pop-h2 mt-1">
            {lang === "hi" ? "आज के ग्रह और आपकी राशि" : "Daily Horoscope by Zodiac Sign"}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Horoscope period"
          className="panel flex items-center flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-full rounded-full p-1 gap-1"
        >
          {periods.map((p) => {
            const active = p === period;
            const label = PERIOD_LABELS[p]?.[lang === "hi" ? "shortHi" : "shortEn"] || p;
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(p)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  active ? "bg-gold text-on-gold shadow-sm" : "text-mist hover:text-star"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 12-Sign Selector */}
      <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-12 md:overflow-visible md:pb-0">
        {ENGLISH_SIGN_METAS.map((m) => {
          const active = m.slug === sign;
          return (
            <button
              key={m.slug}
              type="button"
              onClick={() => setSign(m.slug)}
              className={`flex shrink-0 min-w-[4.7rem] md:min-w-0 flex-col items-center rounded-2xl border px-2 py-2.5 text-center transition ${
                active
                  ? "border-gold bg-gold/15 text-star shadow-sm"
                  : "border-fg/10 bg-night/70 text-mist hover:border-gold/40 hover:text-star"
              }`}
            >
              <span className="text-xl leading-none" aria-hidden>
                {m.glyph}
              </span>
              <span className="mt-1.5 text-xs font-bold text-star">{lang === "hi" ? m.rashiHi : m.name}</span>
              <span className="text-[0.65rem] text-haze">{lang === "hi" ? m.name : m.rashi}</span>
            </button>
          );
        })}
      </div>

      {/* Detail Card */}
      <div className="panel mt-5 grid gap-6 p-6 md:grid-cols-[1.15fr_1fr] md:p-8">
        {/* Left column */}
        <div className="flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-gold/40 bg-gold/15 text-2xl text-gold">
                {signMeta.glyph}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold text-star">
                    {lang === "hi" ? `${signMeta.rashiHi} (${signMeta.name})` : signMeta.name}
                  </h3>
                  <span className="rounded-full border border-aurora/35 bg-aurora/15 px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wider text-aurora">
                    {periodLabel}
                  </span>
                </div>
                <p className="text-xs text-haze">{signMeta.westernDates} · {signMeta.rashi}</p>
              </div>
            </div>

            <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-mist sm:text-base">
              {insight.replace(/\s*\n+\s*/g, " ").trim()}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-star">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-fg/10 bg-fg/5 px-3 py-1">
                <span className="text-haze">{lang === "hi" ? "शुभ अंक" : "Lucky #"}:</span>
                <span className="text-gold">{luckyNumber}</span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-fg/10 bg-fg/5 px-3 py-1">
                <span className="text-haze">{lang === "hi" ? "शुभ रंग" : "Color"}:</span>
                <span className="h-2.5 w-2.5 rounded-full border border-fg/30" style={{ backgroundColor: colorHex }} />
                <span>{luckyColor}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={horoscopeSpokeHref(lang, period, sign)} className="btn-primary !text-sm">
              <span>{lang === "hi" ? "पूरा राशिफल पढ़ें" : "Get my detailed horoscope"}</span>
              <ArrowRight size={15} />
            </Link>
            <Link to={withLang(lang, "/lumi")} className="btn-secondary !text-sm">
              <Sparkles size={14} />
              <span>{lang === "hi" ? "ज्योतिषी से पूछें" : "Talk to a specialist"}</span>
            </Link>
          </div>
        </div>

        {/* Right column: 4 Pillar Progress Bars */}
        <div className="flex flex-col justify-center gap-4 rounded-2xl border border-fg/10 bg-ink/40 p-5">
          {PILLARS.map((p) => {
            const val = Math.max(20, Math.min(99, Math.round(scores[p.key] ?? 75)));
            return (
              <div key={p.key}>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="tracking-wider text-star">{lang === "hi" ? p.labelHi : p.label}</span>
                  <span className="text-mist">
                    {scoreStatus(val, lang)} · <span className="text-star">{val}%</span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-fg/10">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${val}%`, background: p.gradient }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
