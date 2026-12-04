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
export type MatchForm = { title: string; subtitle: string; person1Title: string; person2Title: string; buttonLabel: string; fields: BirthFieldKey[]; questions: CustomField[] };

export type Faq = { question: string; answer: string };

export type Listing = { group: string; sortOrder: number; shortDescription: string; icon: string };

export type CalculatorListItem = {
  _id: string;
  calculatorId: string;
  name: string;
  slug: string;
  lang: Lang;
  category?: string;
  hero?: { h1?: string; subtitle?: string };
  listing?: Listing;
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
  formMode?: "standard" | "matching";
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

export type CalculatorResult = {
  calculator: { calculatorId: string; slug: string; name: string; lang: Lang; calculatorType?: string };
  result: { primary: unknown; all: KarakaRank[] };
  analysis: Record<string, unknown>;
  cached: boolean;
};

export type ApiErrorBody = { success: false; message: string; details?: { field: string; message: string }[] };

export type PublicEnv = { apiUrl: string; siteUrl: string; allowIndexing: boolean; googleSiteVerification?: string };
