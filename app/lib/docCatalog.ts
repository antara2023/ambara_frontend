// The calculator hub as laid out in the "Category Color Codes" doc: the categories below, each with its own colour, and a
// fixed "Popular" list whose cards take the colour of their home category.
//   color = icons, labels and borders        tint = card background
// The calculators themselves come from the database. Every entry below says which database record(s) it stands for
// (`match`: slug or calculatorId, first hit wins). An entry with no record yet is simply not shown, so nothing links to a
// page that does not exist; it appears as soon as the calculator is created in the admin.
import { cardTitle, HIDDEN_IDS, isSarkari, type IconName } from "./catalog";
import { KUNDLI_PAGES } from "./forms";
import type { CalculatorListItem, Lang } from "./types";

type Entry = {
  id: string;
  label: string;
  icon: IconName;
  /** slugs / calculatorIds that count as this calculator */
  match: string[];
  /** one of the six Kundli matching pages (their address is /kundli-matching/...) */
  kundli?: string;
  /** shown even without a database record (the page is built into the site) */
  builtIn?: string;
};

type CategoryDef = { key: string; title: Record<Lang, string>; text: Record<Lang, string>; color: string; tint: string; entries: Entry[] };

export const DOC_CATEGORIES: CategoryDef[] = [
  {
    key: "kundli",
    title: { en: "Kundli & Birth Chart", hi: "कुंडली और जन्म कुंडली" },
    text: { en: "Your full birth chart, planet by planet.", hi: "आपकी पूरी जन्म कुंडली, ग्रह दर ग्रह।" },
    color: "#4338CA",
    tint: "#E0E7FF",
    entries: [
      { id: "kundli-online", label: "Kundli Online", icon: "scroll", match: ["kundli-online", "kundli-calculator", "kundli"] },
      { id: "birth-chart-calculator", label: "Birth Chart Calculator", icon: "orbit", match: ["birth-chart-calculator"] },
    ],
  },
  {
    key: "love",
    title: { en: "Love & Compatibility", hi: "प्रेम और अनुकूलता" },
    text: { en: "How two people match: by name, by birth details and by sign.", hi: "दो लोगों का मेल: नाम, जन्म विवरण और राशि से।" },
    color: "#BE185D",
    tint: "#FCE7F3",
    entries: [
      { id: "kundli-matching", label: "Kundli Matching", icon: "rings", match: [], kundli: "kundli-matching" },
      { id: "kundli-matching-by-name", label: "by Name", icon: "rings", match: [], kundli: "matching-by-name" },
      { id: "kundli-matching-without-birth-time", label: "Without Birth Time", icon: "clock", match: [], kundli: "matching-without-birth-time" },
      { id: "guna-milan-score", label: "Guna Milan Score", icon: "merge", match: [], kundli: "guna-milan-scores" },
      { id: "love-calculator", label: "Love Calculator", icon: "heart", match: ["love-calculator"], builtIn: "/calculators/love-calculator" },
      { id: "zodiac-compatibility-calculator", label: "Zodiac Compatibility", icon: "heart", match: ["zodiac-compatibility-calculator"] },
      { id: "marriage-date-calculator", label: "Marriage Date Calculator", icon: "calendar-heart", match: ["marriage-date-calculator", "vivah-muhurat-calculator"] },
    ],
  },
  {
    key: "zodiac",
    title: { en: "Zodiac Signs & Nakshatra", hi: "राशि और नक्षत्र" },
    text: { en: "Your Moon, Sun and rising signs and your birth star.", hi: "आपकी चंद्र, सूर्य और लग्न राशि तथा जन्म नक्षत्र।" },
    color: "#7C3AED",
    tint: "#EDE9FE",
    entries: [
      { id: "moon-sign-calculator", label: "Moon Sign (Rashi)", icon: "moon", match: ["moon-sign-calculator"] },
      { id: "ascendant-calculator", label: "Ascendant (Lagna / Rising Sign)", icon: "sunrise", match: ["ascendant-calculator", "lagna-ascendant-calculator", "lagna-calculator", "rising-sign-calculator"] },
      { id: "nakshatra-calculator", label: "Nakshatra Calculator", icon: "star", match: ["nakshatra-calculator"] },
      { id: "sun-sign-calculator", label: "Sun Sign Calculator", icon: "sun", match: ["sun-sign-calculator"] },
    ],
  },
  {
    key: "dosha",
    title: { en: "Doshas & Remedies", hi: "दोष और उपाय" },
    text: { en: "Check the doshas in your chart and the remedies that help.", hi: "अपनी कुंडली के दोष देखें और सहायक उपाय जानें।" },
    color: "#C2410C",
    tint: "#FFEDD5",
    entries: [
      { id: "manglik-calculator", label: "Manglik (Mangal Dosh)", icon: "flame", match: ["manglik-calculator", "mangalik-dosh-calculator"] },
      { id: "sade-sati-calculator", label: "Sade Sati Calculator", icon: "clock", match: ["sade-sati-calculator"] },
      { id: "kaal-sarp-dosh-calculator", label: "Kaal Sarp Dosh Calculator", icon: "shield-alert", match: ["kaal-sarp-dosh-calculator", "kaal-sarp-dosha"] },
      { id: "gemstone-calculator", label: "Gemstone Calculator", icon: "gem", match: ["gemstone-calculator"] },
    ],
  },
  {
    key: "numerology",
    title: { en: "Numerology", hi: "अंक ज्योतिष" },
    text: { en: "The numbers in your name and birth date.", hi: "आपके नाम और जन्म तिथि के अंक।" },
    color: "#0F766E",
    tint: "#CCFBF1",
    entries: [
      { id: "numerology-calculator", label: "Numerology Calculator", icon: "hash", match: ["numerology-calculator"] },
      { id: "name-numerology-calculator", label: "Name Numerology", icon: "hash", match: ["name-numerology-calculator"] },
      { id: "mulank-calculator", label: "Mulank Calculator", icon: "hash", match: ["mulank-calculator"] },
      { id: "life-path-number-calculator", label: "Life Path Number", icon: "map", match: ["life-path-number-calculator"] },
      { id: "destiny-number-calculator", label: "Destiny Number", icon: "compass", match: ["destiny-number-calculator"] },
      { id: "lucky-number-calculator", label: "Lucky Number", icon: "clover", match: ["lucky-number-calculator"] },
    ],
  },
  {
    key: "panchang",
    title: { en: "Panchang & Timing", hi: "पंचांग और समय" },
    text: { en: "Tithi, dasha and the timing of things.", hi: "तिथि, दशा और समय की गणना।" },
    color: "#A16207",
    tint: "#FEF9C3",
    entries: [
      { id: "panchang-calculator", label: "Panchang Calculator", icon: "calendar-days", match: ["panchang-calculator"] },
      { id: "tithi-calculator", label: "Tithi Calculator", icon: "moon-star", match: ["tithi-calculator"] },
      { id: "dasha-calculator", label: "Dasha Calculator", icon: "calendar-clock", match: ["dasha-calculator", "vimshottari-dasha-calculator"] },
    ],
  },
  {
    // No built-in entries on purpose: calculators are placed here from the admin (Hub category = Career & Jobs), and the
    // heading shows up on the Calculators page as soon as one is. The backend accepts the same key (calculator.schemas.js).
    key: "career",
    title: { en: "Career & Jobs", hi: "करियर और नौकरी" },
    text: { en: "When a job may come, which field suits you, and how your career is likely to grow.", hi: "नौकरी कब मिल सकती है, कौन सा क्षेत्र आपके अनुकूल है और करियर कैसे आगे बढ़ेगा।" },
    color: "#15803D",
    tint: "#DCFCE7",
    entries: [],
  },
];

/** Popular Calculators: no colour of their own, each uses its home category's colour. */
const POPULAR_IDS = ["kundli-online", "kundli-matching", "love-calculator", "moon-sign-calculator", "manglik-calculator", "numerology-calculator"];

/** Neutral colours for calculators that are in the database but in none of the six categories. */
const OTHER = { color: "#475569", tint: "#E2E8F0" };

export type HubItem = {
  id: string;
  /** address without the language prefix */
  path: string;
  title: string;
  description: string;
  icon: IconName;
  color: string;
  tint: string;
  calculatorId?: string;
};
export type HubCategory = { key: string; title: string; text: string; color: string; tint: string; items: HubItem[] };
export type DocHub = { popular: HubItem[]; categories: HubCategory[] };

/** Addresses from the doc that differ from the database slug: /calculators/<key> goes to the first slug that exists. */
export const DOC_ALIASES: Record<string, string[]> = Object.fromEntries(
  DOC_CATEGORIES.flatMap((c) => c.entries).filter((e) => !e.kundli && e.match.length > 1).map((e) => [e.id, e.match]),
);

/** The doc's Kundli matching addresses (/calculators/kundli-matching/<key>) and where they live on the site. */
export const KUNDLI_ALIASES: Record<string, string> = {
  "by-name": "matching-by-name",
  "without-birth-time": "matching-without-birth-time",
  "for-marriage": "matching-for-marriage",
  "guna-milan-score": "guna-milan-scores",
  ashtakoota: "ashtakoota",
};

const describe = (c?: CalculatorListItem) => c?.listing?.shortDescription || c?.hero?.subtitle || "";

export function buildDocHub(list: CalculatorListItem[], lang: Lang, matching: CalculatorListItem[] = []): DocHub {
  // Sarkari (exam) calculators stay off the hub unless the admin ticks Most Popular or picks a Hub category for them
  const visible = list.filter((c) => !HIDDEN_IDS.has(c.calculatorId) && (!isSarkari(c) || c.listing?.group === "popular" || !!c.listing?.hubCategory));
  const find = (keys: string[]) => {
    for (const k of keys) {
      const hit = visible.find((c) => c.slug === k || c.calculatorId === k);
      if (hit) return hit;
    }
    return undefined;
  };

  const used = new Set<string>();
  const byId = new Map<string, HubItem>();
  // The category chosen in the admin ("Hub category") wins over the built-in placement below
  const chosen = (c?: CalculatorListItem) => DOC_CATEGORIES.find((x) => x.key === c?.listing?.hubCategory);
  const bucket = new Map<string, HubItem[]>(DOC_CATEGORIES.map((c) => [c.key, []]));
  const put = (home: CategoryDef, e: Entry, calc: CalculatorListItem | undefined, path: string, title: string, description: string) => {
    const cat = chosen(calc) ?? home;
    const item: HubItem = { id: e.id, path, title, description, icon: e.icon, color: cat.color, tint: cat.tint, calculatorId: calc?.calculatorId };
    bucket.get(cat.key)!.push(item);
    byId.set(e.id, item);
    if (calc) used.add(calc.calculatorId);
  };
  for (const cat of DOC_CATEGORIES) {
    for (const e of cat.entries) {
      if (e.kundli) {
        // The six Kundli matching pages: shown once their page is live
        const page = KUNDLI_PAGES.find((p) => p.slug === e.kundli);
        const calc = matching.find((c) => c.slug === e.kundli);
        if (page && calc) put(cat, e, calc, page.path, e.label, describe(calc) || page.subtitle);
      } else {
        const calc = find(e.match);
        if (calc) put(cat, e, calc, `/calculators/${calc.slug}`, lang === "hi" ? cardTitle(calc) : e.label, describe(calc));
        else if (e.builtIn) put(cat, e, undefined, e.builtIn, e.label, lang === "hi" ? "प्रेम, आकर्षण, मित्रता और संवाद में अपनी अनुकूलता का स्कोर जानें।" : "Discover your compatibility score across love, chemistry, friendship and communication.");
      }
    }
  }
  // Calculators that are not in the built-in lists but were given a Hub category in the admin
  for (const c of visible) {
    const cat = chosen(c);
    if (!cat || used.has(c.calculatorId)) continue;
    const item: HubItem = { id: c.calculatorId, path: `/calculators/${c.slug}`, title: cardTitle(c), description: describe(c), icon: "sparkles", color: cat.color, tint: cat.tint, calculatorId: c.calculatorId };
    bucket.get(cat.key)!.push(item);
    used.add(c.calculatorId);
  }
  const categories: HubCategory[] = DOC_CATEGORIES.map((cat) => ({ key: cat.key, title: cat.title[lang], text: cat.text[lang], color: cat.color, tint: cat.tint, items: bucket.get(cat.key)! })).filter((c) => c.items.length);

  // Calculators that exist but are in none of the six categories stay visible, in a neutral "More" section
  const more: HubItem[] = visible
    .filter((c) => !used.has(c.calculatorId))
    .map((c) => ({ id: c.calculatorId, path: `/calculators/${c.slug}`, title: cardTitle(c), description: describe(c), icon: "sparkles" as IconName, ...OTHER, calculatorId: c.calculatorId }));
  if (more.length) {
    categories.push({ key: "more", title: lang === "hi" ? "और कैलकुलेटर" : "More calculators", text: lang === "hi" ? "वैदिक ज्योतिष के अन्य उपकरण।" : "More Vedic astrology tools.", ...OTHER, items: more });
  }

  // Admin "Sort order": 1, 2, 3… come first; 0 keeps the normal place (sort() is stable)
  const orderOf = new Map(list.map((c) => [c.calculatorId, c.listing?.sortOrder ?? 0]));
  const rank = (i: HubItem) => orderOf.get(i.calculatorId ?? "") || Number.MAX_SAFE_INTEGER;
  const bySortOrder = (items: HubItem[]) => items.sort((x, y) => rank(x) - rank(y));
  categories.forEach((c) => bySortOrder(c.items));

  // Popular = every calculator ticked "Include in Most Popular". Kundli Matching and the Love Calculator have no such
  // tick box, so they are always there. While nothing is ticked, the doc's list is shown.
  const all = categories.flatMap((x) => x.items);
  const ticked = visible.flatMap((c) => (c.listing?.group === "popular" ? all.filter((i) => i.calculatorId === c.calculatorId) : []));
  const defaults = POPULAR_IDS.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const fixed = defaults.filter((i) => i.id === "kundli-matching" || i.id === "love-calculator");
  const popular = bySortOrder(ticked.length ? [...fixed, ...ticked.filter((i) => !fixed.includes(i))] : defaults);
  return { popular, categories };
}

/** Kundli matching pages whose share image has another file name than the page slug. */
const KUNDLI_OG: Record<string, string> = {
  "matching-by-name": "kundli-matching-by-name",
  "matching-without-birth-time": "kundli-matching-without-birth-time",
  "matching-for-marriage": "kundli-matching-for-marriage",
  "guna-milan-scores": "guna-milan-score",
};

/** Path of the share image (public/og/*.png, made by scripts/make_og.py) for a calculator slug or id; "default" when it has none. */
export function ogImagePath(slugOrId: string | undefined): string {
  const key = slugOrId ?? "";
  if (KUNDLI_OG[key]) return `/og/${KUNDLI_OG[key]}.png`;
  if (key === "kundli-matching" || key === "ashtakoota") return `/og/${key}.png`;
  const entry = DOC_CATEGORIES.flatMap((c) => c.entries).find((e) => e.id === key || e.match.includes(key));
  return `/og/${entry?.id ?? "default"}.png`;
}
