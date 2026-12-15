import { Link, useNavigate } from "react-router";
import { ArrowRight, Briefcase, ChevronRight, Heart, HeartHandshake, ShieldPlus, Sparkles, Wallet } from "lucide-react";
import {
  EN_ZODIACS,
  PERIOD_LABELS,
  categoryPeriodSlug,
  type EnZodiac,
  type HoroscopeCategoryKey,
} from "~/constants/hindiZodiac";
import { ENGLISH_SIGN_METAS, resolveColorHex, type EnglishSignDaily } from "~/utils/englishHoroscopeEngine";
import { horoscopeSpokePath } from "./HoroscopeShared";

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

const CATEGORY_META: Record<
  HoroscopeCategoryKey,
  {
    short: string;
    title: string;
    icon: typeof Heart;
    tone: string;
    barColor: string;
    scoreKey: keyof EnglishSignDaily["scores"];
    subLabels: [string, string];
    subKeys: [string, string];
  }
> = {
  love: {
    short: "Love",
    title: "Love & Relationships",
    icon: Heart,
    tone: "text-rose",
    barColor: "bg-rose",
    scoreKey: "love",
    subLabels: ["For Singles", "For Couples"],
    subKeys: ["singles", "couples"],
  },
  career: {
    short: "Career",
    title: "Career & Work",
    icon: Briefcase,
    tone: "text-gold",
    barColor: "bg-gold",
    scoreKey: "career",
    subLabels: ["Jobs & Growth", "Workplace & Decisions"],
    subKeys: ["jobs", "work"],
  },
  finance: {
    short: "Finance",
    title: "Finance & Money",
    icon: Wallet,
    tone: "text-lagoon",
    barColor: "bg-lagoon",
    scoreKey: "money",
    subLabels: ["Money & Income", "Savings & Planning"],
    subKeys: ["money", "savings"],
  },
  health: {
    short: "Health",
    title: "Health & Wellness",
    icon: ShieldPlus,
    tone: "text-lagoon",
    barColor: "bg-lagoon",
    scoreKey: "health",
    subLabels: ["Energy & Vitality", "Routine & Mindfulness"],
    subKeys: ["energy", "routine"],
  },
  family: {
    short: "Family",
    title: "Family & Home",
    icon: HeartHandshake,
    tone: "text-aurora",
    barColor: "bg-aurora",
    scoreKey: "family",
    subLabels: ["Home & Harmony", "Elders & Loved Ones"],
    subKeys: ["home", "elders"],
  },
};

const DURATION_PILLS = [
  { base: "horoscope-yesterday", suffix: "Yesterday" },
  { base: "horoscope-today", suffix: "Today" },
  { base: "horoscope-tomorrow", suffix: "Tomorrow" },
  { base: "weekly-horoscope", suffix: "Weekly" },
  { base: "monthly-horoscope", suffix: "Monthly" },
] as const;

export function HoroscopeCategorySpokeView({
  currentType,
  category,
  basePeriod,
  zodiac,
  dateDisplay,
  enSign,
}: {
  currentType: string;
  category: HoroscopeCategoryKey;
  basePeriod: string;
  zodiac: EnZodiac;
  dateDisplay: string;
  enSign: EnglishSignDaily;
}) {
  const navigate = useNavigate();
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const baseLabel = PERIOD_LABELS[basePeriod]?.en || "Horoscope Today";
  const baseShort = PERIOD_LABELS[basePeriod]?.shortEn || "Today";
  const skyPossessive =
    basePeriod === "weekly-horoscope"
      ? "THIS WEEK'S"
      : basePeriod === "monthly-horoscope"
        ? "THIS MONTH'S"
        : `${baseShort.toUpperCase()}'S`;
  const colorHex = resolveColorHex(enSign.luckyColor, enSign.defaultColorHex);
  const score = enSign.scores?.[meta.scoreKey] || 0;

  const subMap = enSign.subSections?.[category] as Record<string, string> | undefined;
  const subItems = [
    { key: meta.subKeys[0], label: meta.subLabels[0], text: subMap?.[meta.subKeys[0]] || "" },
    { key: meta.subKeys[1], label: meta.subLabels[1], text: subMap?.[meta.subKeys[1]] || "" },
  ].filter((x) => Boolean(x.text));

  const mainText = enSign[category] || "";
  const fullParas = formatHoroscopeParagraphs(mainText);

  return (
    <div className="pb-16">
      <section className="border-b border-fg/10 bg-gradient-to-b from-night/80 to-ink py-5 sm:py-7">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-haze sm:text-sm">
            <Link to="/" className="hover:text-star">Home</Link>
            <ChevronRight size={14} />
            <Link to={`/horoscope/${basePeriod}`} className="hover:text-star">{baseLabel}</Link>
            <ChevronRight size={14} />
            <Link to={horoscopeSpokePath("en", basePeriod, zodiac)} className="hover:text-star">{enSign.name}</Link>
            <ChevronRight size={14} />
            <span className="text-mist" aria-current="page">{meta.short}</span>
          </nav>

          {/* Hero Card */}
          <div className="panel p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-gold/40 bg-gold/15 text-2xl text-gold">
                  {enSign.glyph}
                </span>
                <div>
                  <h1 className="font-display text-2xl font-bold text-star sm:text-3xl">
                    {enSign.name} {meta.short} Horoscope {baseShort}
                  </h1>
                  <p className="mt-0.5 text-xs text-mist sm:text-sm">
                    {enSign.rashi} · {enSign.westernDates} · {dateDisplay}
                  </p>
                </div>
              </div>

              <label className="shrink-0">
                <span className="sr-only">Change sign</span>
                <select
                  value={zodiac}
                  onChange={(e) => navigate(horoscopeSpokePath("en", currentType, e.target.value as EnZodiac))}
                  className="field !py-2 text-sm"
                >
                  {ENGLISH_SIGN_METAS.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.glyph} {m.name} ({m.rashi})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Period switcher + CTA */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-fg/10 pt-4">
              <div className="flex w-full flex-nowrap items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
                <Link
                  to={horoscopeSpokePath("en", basePeriod, zodiac)}
                  className="shrink-0 whitespace-nowrap rounded-full border border-fg/15 bg-fg/5 px-3.5 py-1.5 text-xs font-semibold text-mist transition hover:border-fg/30 hover:text-star"
                >
                  All Areas
                </Link>
                {DURATION_PILLS.map((dp) => {
                  const slug = categoryPeriodSlug(category, dp.base);
                  const active = slug === currentType;
                  return (
                    <Link
                      key={dp.base}
                      to={horoscopeSpokePath("en", slug, zodiac)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border border-gold/60 bg-gold/20 text-gold shadow-sm"
                          : "border border-fg/15 bg-fg/5 text-mist hover:border-fg/30 hover:text-star"
                      }`}
                    >
                      {meta.short} {dp.suffix}
                    </Link>
                  );
                })}
              </div>

              <Link to="/lumi" className="btn-primary !px-4 !py-1.5 !text-xs">
                <Sparkles size={13} />
                <span>Ask {enSign.name} {meta.short.toLowerCase()} expert</span>
              </Link>
            </div>

            {/* Zodiac Pills */}
            <div className="mt-3 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
              {EN_ZODIACS.map((z) => {
                const sm = ENGLISH_SIGN_METAS.find((m) => m.slug === z)!;
                const active = z === zodiac;
                return (
                  <Link
                    key={z}
                    to={horoscopeSpokePath("en", currentType, z)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "border border-aurora/60 bg-aurora/20 text-star"
                        : "border border-fg/10 bg-fg/[0.03] text-mist hover:border-fg/25 hover:text-star"
                    }`}
                  >
                    {sm.name}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <main className="mx-auto mt-6 max-w-6xl px-4 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-8">
            {/* Sky Context Card */}
            <section className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-aurora">
                  {skyPossessive} SKY FOR {meta.short.toUpperCase()} · {enSign.name.toUpperCase()}
                </p>
                <span className="rounded-full border border-fg/10 bg-fg/5 px-2.5 py-0.5 text-[0.7rem] font-semibold text-mist">
                  Vedic Transit
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Moon Sign</p>
                  <p className="mt-1 text-sm font-bold text-star">{enSign.moonSign}</p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Nakshatra</p>
                  <p className="mt-1 text-sm font-bold text-star">{enSign.nakshatra}</p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">House / Position</p>
                  <p className="mt-1 text-sm font-bold text-star">{enSign.moonHouseLabel.replace("Moon in your ", "")}</p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Tone</p>
                  <p className="mt-1 text-sm font-bold text-gold">{enSign.tone}</p>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-mist sm:text-sm">
                <span className="font-bold text-star">Cosmic {meta.short} Synthesis:</span> With the Moon transiting {enSign.moonSign} ({enSign.moonHouseLabel.toLowerCase()}) in {enSign.nakshatra} Nakshatra, focus centers on {enSign.theme.toLowerCase()}.
              </p>
            </section>

            {/* Full Detail Forecast Card (no truncation) */}
            <section className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Icon size={20} className={meta.tone} />
                  <h2 className="font-display text-xl font-semibold text-star">
                    {baseShort} {meta.short} Forecast
                  </h2>
                  <span className="text-xs text-haze">· {dateDisplay}</span>
                </div>
                {score > 0 && (
                  <span className="text-xs font-bold text-gold">{score}% {meta.short} Harmony</span>
                )}
              </div>

              {score > 0 && (
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
                  <div className={`h-full rounded-full ${meta.barColor}`} style={{ width: `${Math.min(100, Math.max(10, score))}%` }} />
                </div>
              )}

              {subItems.length > 0 ? (
                <div className="mt-5 space-y-4">
                  {subItems.map((sub) => {
                    const subParas = formatHoroscopeParagraphs(sub.text);
                    return (
                      <div key={sub.key} className="rounded-xl border border-fg/10 bg-ink/40 p-4 sm:p-5">
                        <p className={`text-xs font-extrabold uppercase tracking-wider ${meta.tone}`}>
                          {sub.label} · {enSign.name}
                        </p>
                        <div className="mt-2.5 space-y-3">
                          {subParas.map((para, idx) => (
                            <p key={idx} className="text-sm leading-relaxed text-mist text-pretty sm:text-base">
                              {para}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {fullParas.map((para, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-mist text-pretty sm:text-base">
                      {para}
                    </p>
                  ))}
                </div>
              )}
            </section>

            {/* Extras Card */}
            <section className="panel p-5 sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-wider text-gold">
                {skyPossessive} {meta.short.toUpperCase()} EXTRAS · {enSign.name.toUpperCase()}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Lucky Colour</p>
                  <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-star">
                    {enSign.luckyColor && <span className="h-3 w-3 rounded-full border border-fg/30" style={{ backgroundColor: colorHex }} />}
                    <span>{enSign.luckyColor || "—"}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Lucky Number</p>
                  <p className="mt-1.5 text-sm font-bold text-gold">{enSign.luckyNumber || "—"}</p>
                </div>
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="panel p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-haze">
                OTHER {enSign.name.toUpperCase()} HOROSCOPE
              </p>
              <div className="mt-3 space-y-2">
                {(Object.keys(CATEGORY_META) as HoroscopeCategoryKey[]).map((catKey) => {
                  const cm = CATEGORY_META[catKey];
                  const slug = categoryPeriodSlug(catKey, basePeriod);
                  const active = catKey === category;
                  return (
                    <Link
                      key={catKey}
                      to={horoscopeSpokePath("en", slug, zodiac)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-gold/50 bg-gold/10 text-gold"
                          : "border-fg/10 bg-ink/40 text-mist hover:border-fg/25 hover:text-star"
                      }`}
                    >
                      <span>{enSign.name} {cm.title}</span>
                      <ChevronRight size={14} />
                    </Link>
                  );
                })}
                <Link
                  to={horoscopeSpokePath("en", basePeriod, zodiac)}
                  className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5 text-xs font-semibold text-mist transition hover:border-fg/25 hover:text-star"
                >
                  <span>Complete {enSign.name} {baseShort}</span>
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>

            <div className="panel border-aurora/35 bg-gradient-to-br from-aurora/15 to-ink p-5">
              <p className="text-[0.65rem] font-extrabold uppercase tracking-wider text-aurora">Personal Guidance</p>
              <h3 className="mt-1 font-display text-lg font-bold text-star">
                Ask Lumi about your {meta.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-mist">
                Get personalized astrological guidance tailored to your birth chart and current planetary transits.
              </p>
              <Link to="/lumi" className="btn-primary mt-4 w-full justify-center !text-xs">
                <span>Chat with Lumi</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="panel p-5">
              <h3 className="font-display text-base font-bold text-star">
                Lucky for {enSign.name} ({baseShort})
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Lucky Colour</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-star">
                    {enSign.luckyColor && <span className="h-2.5 w-2.5 rounded-full border border-fg/30" style={{ backgroundColor: colorHex }} />}
                    <span>{enSign.luckyColor || "—"}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Lucky Number</p>
                  <p className="mt-1 text-xs font-bold text-gold">{enSign.luckyNumber || "—"}</p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Moon Sign</p>
                  <p className="mt-1 text-xs font-bold text-star">{enSign.moonSign}</p>
                </div>
                <div className="rounded-xl border border-fg/10 bg-ink/40 p-3">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Nakshatra</p>
                  <p className="mt-1 text-xs font-bold text-star">{enSign.nakshatra}</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
