export const EN_ZODIACS = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
] as const;

export type EnZodiac = (typeof EN_ZODIACS)[number];

export const EN_TO_HI_PERIOD: Record<string, string> = {
  "horoscope-yesterday": "beeta-kal-ka-rashifal",
  "horoscope-today": "aaj-ka-rashifal",
  "horoscope-tomorrow": "kal-ka-rashifal",
  "weekly-horoscope": "saptahik-rashifal",
  "monthly-horoscope": "masik-rashifal",
  "horoscope-2026": "2026-rashifal",
  "horoscope-2027": "2027-rashifal",
  "love-horoscope-today": "aaj-ka-love-rashifal",
  "career-horoscope-today": "aaj-ka-career-rashifal",
  "finance-horoscope-today": "aaj-ka-finance-rashifal",
  "health-horoscope-today": "aaj-ka-health-rashifal",
  "family-horoscope-today": "aaj-ka-family-rashifal",
};

export const HI_TO_EN_PERIOD: Record<string, string> = Object.fromEntries(
  Object.entries(EN_TO_HI_PERIOD).map(([en, hi]) => [hi, en]),
);

export const EN_TO_HI_ZODIAC: Record<EnZodiac, string> = {
  aries: "mesh",
  taurus: "vrishabh",
  gemini: "mithun",
  cancer: "kark",
  leo: "singh",
  virgo: "kanya",
  libra: "tula",
  scorpio: "vrishchik",
  sagittarius: "dhanu",
  capricorn: "makar",
  aquarius: "kumbh",
  pisces: "meen",
};

export const HI_TO_EN_ZODIAC: Record<string, EnZodiac> = Object.fromEntries(
  Object.entries(EN_TO_HI_ZODIAC).map(([en, hi]) => [hi, en as EnZodiac]),
) as Record<string, EnZodiac>;

export const ALL_EN_PERIODS = Object.keys(EN_TO_HI_PERIOD);
export const ALL_HI_PERIODS = Object.values(EN_TO_HI_PERIOD);

export const PERIOD_LABELS: Record<string, { en: string; hi: string; shortEn: string; shortHi: string }> = {
  "horoscope-yesterday": { en: "Horoscope Yesterday", hi: "बीता कल राशिफल", shortEn: "Yesterday", shortHi: "बीता कल" },
  "horoscope-today": { en: "Horoscope Today", hi: "आज का राशिफल", shortEn: "Today", shortHi: "आज" },
  "horoscope-tomorrow": { en: "Horoscope Tomorrow", hi: "कल का राशिफल", shortEn: "Tomorrow", shortHi: "कल" },
  "weekly-horoscope": { en: "Weekly Horoscope", hi: "साप्ताहिक राशिफल", shortEn: "Weekly", shortHi: "साप्ताहिक" },
  "monthly-horoscope": { en: "Monthly Horoscope", hi: "मासिक राशिफल", shortEn: "Monthly", shortHi: "मासिक" },
  "horoscope-2026": { en: "Horoscope 2026", hi: "राशिफल 2026", shortEn: "2026", shortHi: "2026" },
  "horoscope-2027": { en: "Horoscope 2027", hi: "राशिफल 2027", shortEn: "2027", shortHi: "2027" },
  "love-horoscope-today": { en: "Love Horoscope Today", hi: "आज का लव राशिफल", shortEn: "Love", shortHi: "प्रेम" },
  "career-horoscope-today": { en: "Career Horoscope Today", hi: "आज का करियर राशिफल", shortEn: "Career", shortHi: "करियर" },
  "finance-horoscope-today": { en: "Finance Horoscope Today", hi: "आज का धन राशिफल", shortEn: "Finance", shortHi: "धन" },
  "health-horoscope-today": { en: "Health Horoscope Today", hi: "आज का स्वास्थ्य राशिफल", shortEn: "Health", shortHi: "स्वास्थ्य" },
  "family-horoscope-today": { en: "Family Horoscope Today", hi: "आज का पारिवारिक राशिफल", shortEn: "Family", shortHi: "परिवार" },
};

export const MAIN_PERIODS = [
  "horoscope-yesterday",
  "horoscope-today",
  "horoscope-tomorrow",
  "weekly-horoscope",
  "monthly-horoscope",
  "horoscope-2026",
  "horoscope-2027",
] as const;

export const TODAY_TOPICS = [
  { type: "horoscope-today", topic: "overview", en: "Overview", hi: "सारांश" },
  { type: "love-horoscope-today", topic: "love", en: "Love", hi: "प्रेम" },
  { type: "career-horoscope-today", topic: "career", en: "Career", hi: "करियर" },
  { type: "finance-horoscope-today", topic: "finance", en: "Finance", hi: "धन" },
  { type: "health-horoscope-today", topic: "health", en: "Health", hi: "स्वास्थ्य" },
  { type: "family-horoscope-today", topic: "family", en: "Family", hi: "परिवार" },
] as const;

/** Language purity check for Hindi routes: must contain Devanagari characters. */
export const hasDevanagari = (text?: string | null): boolean => Boolean(text && /[\u0900-\u097F]/.test(text));

export type HoroscopeCategoryKey = "love" | "career" | "finance" | "health" | "family";

const CATEGORY_TITLE_MAP: Record<HoroscopeCategoryKey, string> = {
  love: "Love",
  career: "Career",
  finance: "Finance",
  health: "Health",
  family: "Family",
};

export function categoryPeriodSlug(category: HoroscopeCategoryKey, basePeriod: string): string {
  const validBase =
    basePeriod === "horoscope-yesterday" ||
    basePeriod === "horoscope-today" ||
    basePeriod === "horoscope-tomorrow" ||
    basePeriod === "weekly-horoscope" ||
    basePeriod === "monthly-horoscope"
      ? basePeriod
      : "horoscope-today";
  return `${category}-${validBase}`;
}

export function parseCategoryPeriod(
  slug: string,
): { category: HoroscopeCategoryKey; basePeriod: string } | null {
  const m = String(slug || "").match(
    /^(love|career|finance|health|family)-(horoscope-(?:yesterday|today|tomorrow)|weekly-horoscope|monthly-horoscope)$/,
  );
  if (!m) return null;
  return { category: m[1] as HoroscopeCategoryKey, basePeriod: m[2] };
}

export function getPeriodLabel(slug: string, lang: "en" | "hi" = "en"): string {
  if (PERIOD_LABELS[slug]) return PERIOD_LABELS[slug][lang];
  const parsed = parseCategoryPeriod(slug);
  if (parsed) {
    const cat = CATEGORY_TITLE_MAP[parsed.category];
    const baseLabel = PERIOD_LABELS[parsed.basePeriod]?.en || "Horoscope";
    return `${cat} ${baseLabel}`;
  }
  return "Horoscope";
}

export function normalizeEnPeriod(slug: string): string | null {
  if (slug in EN_TO_HI_PERIOD) return slug;
  if (parseCategoryPeriod(slug)) return slug;
  if (slug in HI_TO_EN_PERIOD) return HI_TO_EN_PERIOD[slug];
  return null;
}

export function normalizeEnZodiac(slug: string): EnZodiac | null {
  const lower = slug.toLowerCase();
  if ((EN_ZODIACS as readonly string[]).includes(lower)) return lower as EnZodiac;
  if (lower in HI_TO_EN_ZODIAC) return HI_TO_EN_ZODIAC[lower];
  return null;
}
