export type Lang = "en" | "hi";

export type CustomField = {
  name: string;
  label: string;
  type: "text" | "number" | "select";
  placeholder?: string;
  options?: string[];
};

/** The preset birth fields an admin can add to a form. */
export type BirthFieldKey = "name" | "gender" | "dob" | "tob" | "pob";

/** One step of the calculator page, built in the admin: heading, subtitle, preset birth fields and extra questions. */
export type FormDef = { id: string; title: string; subtitle: string; fields: BirthFieldKey[]; questions: CustomField[] };

/** Kundli-matching form: one step, two people side by side asked the same fields; the questions are asked once. */
/** The message for a range of Ashtakoot scores (0-36). It runs from `from` up to the next band's `from` (the last one to 36). */
export type MatchBand = { from: number; headline: string; subline: string; description: string; working: string; careful: string; suggestion: string };

export type MatchForm = {
  title: string;
  subtitle: string;
  person1Title: string;
  person2Title: string;
  buttonLabel: string;
  fields: BirthFieldKey[];
  questions: CustomField[];
  /** A short note shown above the form */
  intro: string;
  /** Messages by score range, lowest first; the first starts at 0 */
  bands: MatchBand[];
};

export type Faq = { question: string; answer: string };

export type Listing = { group: string; sortOrder: number; shortDescription: string; icon: string; hubCategory?: string };

export type CalculatorListItem = {
  _id: string;
  calculatorId: string;
  name: string;
  slug: string;
  lang: Lang;
  category?: string;
  hero?: { h1?: string; subtitle?: string };
  listing?: Listing;
  updatedAt?: string;
};

export type CalculatorContent = CalculatorListItem & {
  isActive: boolean;
  seo: { metaTitle: string; metaDescription: string };
  hero: { h1: string; subtitle: string };
  contentMarkdown: string;
  faqs: Faq[];
  customFields: CustomField[];
  /** Admin-built forms. Empty/missing = the standard form for the calculator type. */
  forms?: FormDef[];
  /** 'standard' (the forms above) or 'matching' (two people side by side, see matchForm) */
  formMode?: "standard" | "matching" | "kundli";
  matchForm?: MatchForm;
  relatedCalculators: unknown[];
  /** "generic" | "charaKarakas" | a Western type (see lib/western.ts) */
  compute: { chartEndpoint: string; calculatorType: string };
  alternate: { lang: Lang; slug: string; category?: string } | null;
  updatedAt?: string;
};

/** Admin view of a calculator: everything, including the AI prompt. */
export type CalculatorAdmin = Omit<CalculatorContent, "alternate"> & { prompt: string; createdAt?: string };

export type BirthDetails = {
  name: string;
  gender: string;
  /** DD/MM/YYYY */
  dob: string;
  /** HH:mm */
  tob: string;
  place: string;
};

export type KarakaRank = {
  planet: string;
  degree: number;
  formattedDegree: string;
  sign: string;
  signNumber: number;
  longitude: number;
  karaka: string;
  description: string;
  rankAbbr: string;
  isRetro: boolean;
};

export type MatchKoota = { key: string; name: string; boy: string; girl: string; points: number; max: number; description: string };
export type MatchDosha = { key: string; label: string; text: string; boy?: boolean | number | null; girl?: boolean | number | null; present?: boolean; percent?: boolean };
export type MatchPlanet = { name: string; zodiac: string; house: number | null; nakshatra: string; pada: number | null; lord: string };
export type MatchResult = {
  variant?: string;
  /** Guna Milan page: the 10-point Dashakoot */
  dashakoot?: { score: number; max: number; kootas: MatchKoota[] } | null;
  /** Marriage page: dosha checks */
  doshas?: { rows: MatchDosha[]; dashkoot: string } | null;
  /** Ashtakoota page: planet positions */
  planets?: { boy: MatchPlanet[]; girl: MatchPlanet[] };
  score: number;
  max: number;
  kootas: MatchKoota[];
  intro: string;
  band: { index: number; count: number; from: number; to: number; headline: string; subline: string; description: string; working: string; careful: string; suggestion: string } | null;
  people: { name: string; approxTime: boolean }[];
};

export type CalculatorResult = {
  calculator: { calculatorId: string; slug: string; name: string; lang: Lang; calculatorType?: string };
  result: { primary: unknown; all: KarakaRank[]; match?: MatchResult };
  /** null for Kundli matching: its words come from the calculator's score ranges, not the AI */
  analysis: Record<string, unknown> | null;
  cached: boolean;
};

export type KundliSection<T = unknown> = { ok: true; data: T } | { ok: false; message: string };

export type KundliResult = {
  birth: { name: string; gender: string; dob: string; tob: string; place: string };
  location: { lat: number; lon: number; tz: number; timezone: string };
  sections: Record<"planets" | "details" | "mahadasha" | "antardasha" | "paryantardasha" | "mangalDosh" | "yogas" | "friendship" | "kpPlanets" | "shadBala", KundliSection>;
  charts: { div: string; svg: string | null }[];
};

export type ApiErrorBody = { success: false; message: string; details?: { field: string; message: string }[] };

export type PublicEnv = { apiUrl: string; siteUrl: string; allowIndexing: boolean; googleSiteVerification?: string };
