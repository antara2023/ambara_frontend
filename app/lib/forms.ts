// Admin-built forms: which preset birth fields exist, who a form is about, what the calculation needs from them.
import { isFutureDob, isValidDob } from "./birth";
import { translate } from "./i18n";
import { FORM_NEEDS, formOf } from "./western";
import type { BirthDetails, BirthFieldKey, CustomField, FormDef, Lang, MatchBand, MatchForm } from "./types";

export const BIRTH_FIELDS: { key: BirthFieldKey; label: string }[] = [
  { key: "name", label: "Full name" },
  { key: "gender", label: "Gender" },
  { key: "dob", label: "Date of birth" },
  { key: "tob", label: "Time of birth" },
  { key: "pob", label: "Place of birth" },
];
export const fieldLabel = (k: BirthFieldKey) => BIRTH_FIELDS.find((f) => f.key === k)?.label ?? k;

/** A form that asks for birth details. The first one is the visitor, the second one a partner. */
export const isPersonForm = (f: FormDef) => f.fields.length > 0;

/** What each person form asks for (index 0 = visitor, 1 = partner). */
export const peopleNeeds = (forms: FormDef[]) =>
  forms.filter(isPersonForm).map((f) => ({ name: f.fields.includes("name"), time: f.fields.includes("tob"), place: f.fields.includes("pob"), dob: f.fields.includes("dob") }));

export const newFormId = () => `f${Math.random().toString(36).slice(2, 8)}`;

/** "Your birth place" -> "yourBirthPlace": a readable key for a question, so the admin never has to invent one. */
export const autoKey = (label: string) =>
  label
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
    .join("")
    .slice(0, 60);

/** Keep only what the form asked for (the rest of a saved profile must not leak into the reading). */
export const pickFields = (b: BirthDetails, fields: BirthFieldKey[]): BirthDetails => ({
  name: fields.includes("name") ? b.name.trim() : "",
  gender: fields.includes("gender") ? b.gender : "",
  dob: fields.includes("dob") ? b.dob : "",
  tob: fields.includes("tob") ? b.tob : "",
  place: fields.includes("pob") ? b.place.trim() : "",
});

export const validatePerson = (b: BirthDetails, fields: BirthFieldKey[], lang: Lang) => {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const e: Partial<Record<keyof BirthDetails, string>> = {};
  if (fields.includes("name") && !b.name.trim()) e.name = t("errName");
  if (fields.includes("gender") && !b.gender) e.gender = t("errGender");
  if (fields.includes("dob")) {
    if (!isValidDob(b.dob)) e.dob = t("errDob");
    else if (isFutureDob(b.dob)) e.dob = t("errDobFuture");
  }
  if (fields.includes("tob") && !/^\d{2}:\d{2}$/.test(b.tob)) e.tob = t("errTob");
  if (fields.includes("pob") && b.place.trim().length < 2) e.place = t("errPob");
  return e;
};

/** The standard form of a calculator type, as admin-built forms (used by "Customize forms" on older calculators). */
export const legacyToForms = (type: string | undefined, questions: CustomField[], lang: Lang): FormDef[] => {
  const kind = formOf(type);
  const needs = FORM_NEEDS[kind];
  const fields: BirthFieldKey[] = ["name", "gender", "dob", ...(needs.time ? (["tob"] as const) : []), ...(needs.place ? (["pob"] as const) : [])];
  const subtitle = kind === "dateOnly" ? translate(lang, "formSubtitleDate") : kind === "numerology" ? translate(lang, "formSubtitleNumerology") : kind === "coupleDate" ? translate(lang, "formSubtitleCoupleDate") : translate(lang, "formSubtitle");
  const forms: FormDef[] = [{ id: newFormId(), title: translate(lang, "formTitle"), subtitle, fields, questions: [] }];
  if (needs.partner) forms.push({ id: newFormId(), title: translate(lang, "partnerTitle"), subtitle: translate(lang, "partnerSubtitle"), fields: [...fields], questions });
  else if (questions.length) forms.push({ id: newFormId(), title: translate(lang, "stepQuestions"), subtitle: translate(lang, "privacyNote"), fields: [], questions });
  return forms;
};

/** Birth details the matching provider needs for each person (the place gives its coordinates and time zone). */
export const MATCH_REQUIRED: BirthFieldKey[] = ["dob", "tob", "pob"];

/** The score the matching provider (Ashtakoot) gives is out of 36. */
export const MATCH_MAX_SCORE = 36;

export const DEFAULT_MATCH_INTRO = `This match has been calculated using your names, going by the traditional method of identifying Moon sign (Rashi) from the first sound of a name — a technique astrologers have used for centuries when exact birth details aren't on hand. It gives you a solid first read on compatibility. For a more precise score, including checks like Mangal Dosha and Nadi Dosha, a full Kundli match with date, time, and place of birth will get you there.`;

/** Starting messages for the four score ranges (0-18, 18-25, 25-33, 33-36). Everything is editable in the admin. */
export const defaultMatchBands = (): MatchBand[] => [
  {
    from: 0,
    headline: `This Match Needs Some Honest Thought`,
    subline: `Your names point to some real differences in temperament and outlook — worth understanding before you go further.`,
    description: `Your score suggests there are noticeable gaps across a few of the eight compatibility factors astrology looks at — things like mental wavelength, temperament, or how easily the two of you might gel as a couple over time. This doesn't mean your relationship can't work. It means you may naturally approach things differently, and that's something worth knowing rather than ignoring.

Since your score is based on names rather than full birth charts, think of it as an early signal, not a final verdict. A complete Kundli match with both your birth details will tell you exactly which areas are mismatched and whether there are remedies that can help.`,
    working: `Even at your score, some koota points are usually still present. No match is a flat zero, and plenty of couples with average-to-low traditional scores build strong, lasting relationships through communication and effort. Your number is a guide, not a sentence.`,
    careful: `Pay attention to how you both handle disagreements, family expectations, and long-term life goals. These are often the areas your score is hinting at.`,
    suggestion: `Don't make a big decision based on this score alone. Get your full Kundli Matching done with accurate birth details — it'll show you exactly where the friction is and whether astrological remedies can ease it.`,
  },
  {
    from: 18,
    headline: `An Average Match — and That's More Common Than You Think`,
    subline: `A workable match with a few areas that could use some give and take.`,
    description: `This is actually the most common score range in real-life matches, so there's no need to panic. Your score suggests a fair foundation between you two, with a few of the eight koota factors not fully aligning.

In practice, this usually plays out as good everyday compatibility with occasional friction in areas like mindset, family adjustment, or pace of decision-making. Plenty of happy, long-married couples sit comfortably in this range. What matters more than the number itself is how willing both of you are to understand and adjust to each other.`,
    working: `Basic compatibility — the kind that supports daily life, physical connection, and general ease of being together — usually shows up well at your score.`,
    careful: `Mental temperament or family-related koota factors are the ones most likely to be a little off for you. Small, recurring disagreements are common here.`,
    suggestion: `Your score is a reasonable starting point, but it's still based on names. A full Kundli match using exact birth details will tell you precisely which factors are weaker and give you a much sharper picture before you commit to anything major.`,
  },
  {
    from: 25,
    headline: `A Good, Promising Match`,
    subline: `Your names suggest strong alignment across most of the key compatibility factors.`,
    description: `Your score is considered favourable in traditional Vedic matching — most of the eight koota factors are working in your favour. It points to good emotional understanding, similar values, and a relationship that's likely to feel comfortable rather than constantly effortful.

This is generally seen as a solid green light for moving forward, whether that's a relationship or marriage conversation. That said, since this is based on names rather than full charts, the finer details — like specific dosha checks — haven't been looked at for you yet.`,
    working: `Emotional connection, mutual respect, and family compatibility tend to be strong points for you at this score. Couples in this range often describe their relationship as "easy" rather than "hard work."`,
    careful: `Even your good match likely has one or two minor friction points, often around finances, career priorities, or daily habits. Nothing dramatic, just worth a conversation.`,
    suggestion: `This is a good sign for you. To be fully confident, especially before a wedding, get the full Kundli Matching done with exact birth details — it'll confirm this score and rule out anything like Mangal Dosha that a name-based check can't catch.`,
  },
  {
    from: 33,
    headline: `An Excellent, Rare Match`,
    subline: `This is about as compatible as it gets on the traditional Vedic scale — a genuinely strong connection.`,
    description: `Your score is considered exceptional in Vedic astrology, and it's not common. It suggests deep alignment across temperament, mental wavelength, emotional needs, and family harmony — the kind of compatibility that astrologers traditionally regard as ideal for a long-term relationship or marriage.

This is a genuinely good sign for you. Even so, a name-based score has its limits, and certain critical checks — like Mangal Dosha and Nadi Dosha — can only be properly assessed with your exact birth date, time, and place.`,
    working: `Strong emotional and mental harmony, shared values, and a natural ease between you two. Your score usually reflects a relationship that feels steady rather than turbulent.`,
    careful: `No score, however high, replaces real communication and effort. Don't let a great number make you complacent — your relationship still needs attention.`,
    suggestion: `This is a wonderful starting point for you. Before any major decision like marriage, confirm it with a full Kundli Matching report using complete birth details — it's the only way to fully rule out doshas and get your verified compatibility score.`,
  },
];

/** The six Kundli matching pages, in the order of the tabs. Each is one calculator with a fixed slug and a fixed address. */
export type KundliPage = { slug: string; path: string; label: string; h1: string; subtitle: string; button: string; person1: string; person2: string; time: boolean; note?: string };
export const KUNDLI_PAGES: KundliPage[] = [
  { slug: "kundli-matching", path: "/kundli-matching", label: "Kundli Matching", h1: "Kundli Matching", subtitle: "", button: "Match Kundli", person1: "Person 1 (Boy)", person2: "Person 2 (Girl)", time: true },
  { slug: "matching-by-name", path: "/kundli-matching/matching-by-name", label: "Matching by Name", h1: "Gun Milan by Name: Kundali Matching by Name", subtitle: "Find your marriage compatibility score instantly using Vedic Guna Milan calculations.", button: "Match Kundli by Name", person1: "Person 1 (Boy)", person2: "Person 2 (Girl)", time: false },
  {
    slug: "matching-without-birth-time",
    path: "/kundli-matching/matching-without-birth-time",
    label: "Matching Without Birth Time",
    h1: "Kundali Matching Without Birth Time", subtitle: "Generate Guna Milan reports based on your date of birth using central planetary offsets.",
    button: "Match Kundli Without Birth Time",
    person1: "Person 1 (Boy)",
    person2: "Person 2 (Girl)",
    time: false,
    note: "No birth time? No problem. Since the exact hour is unknown, this tool casts Moon and Nakshatra charts using a standard sunrise offset (12:00 PM standard calculation coordinates). This delivers highly reliable compatibility scoring for Guna Milan.",
  },
  { slug: "matching-for-marriage", path: "/kundli-matching/matching-for-marriage", label: "Matching for Marriage", h1: "Kundali Matching for Marriage", subtitle: "Comprehensive Guna Milan compatibility report for marriage harmony.", button: "Match Kundli for Marriage", person1: "Person 1 (Boy)", person2: "Person 2 (Girl)", time: true },
  { slug: "guna-milan-scores", path: "/kundli-matching/guna-milan-scores", label: "Guna Milan Scores", h1: "Guna Milan Score Meanings", subtitle: "Calculate your compatibility score and learn what 18, 24, or 28 gunas matched mean for your future.", button: "Calculate Guna Milan Score", person1: "Person 1 (Boy)", person2: "Person 2 (Girl)", time: true },
  { slug: "ashtakoota", path: "/kundli-matching/ashtakoota", label: "Ashtakoota (8 Kootas)", h1: "8 Kootas in Kundali Matching", subtitle: "Deep-dive into the Ashtakoot Milan framework and calculate points out of 36.", button: "Check Ashtakoota Score", person1: "Person 1", person2: "Person 2", time: true },
];
export const KUNDLI_SLUG = "kundli-matching";
export const kundliPage = (slug?: string) => KUNDLI_PAGES.find((p) => p.slug === slug);
/** Fields the match cannot work without (the pages that skip the time use noon) */
export const matchRequired = (slug?: string): BirthFieldKey[] => (kundliPage(slug)?.time === false ? ["dob", "pob"] : MATCH_REQUIRED);

/** Starting text of a new Kundli-matching page (all editable). The matching provider needs date and place of birth for both
 *  people, and the time too on the pages that ask for it. */
export const defaultMatchForm = (lang: Lang, slug = KUNDLI_SLUG): MatchForm => {
  const pg = kundliPage(slug) ?? KUNDLI_PAGES[0];
  return {
    title: translate(lang, "formTitle"),
    subtitle: translate(lang, "formSubtitle"),
    person1Title: pg.person1,
    person2Title: pg.person2,
    buttonLabel: pg.button,
    fields: pg.time ? ["name", "dob", "tob", "pob"] : ["name", "dob", "pob"],
    questions: [],
    intro: pg.note ?? "",
    bands: defaultMatchBands(),
  };
};

export const KUNDLI_GEN_SLUG = "kundli";
export const KUNDLI_GEN_PATH = "/kundli";
export const KUNDLI_REQUIRED: BirthFieldKey[] = ["dob", "tob", "pob"];
export const defaultKundliForms = (lang: Lang): FormDef[] => [
  { id: "kundli", title: translate(lang, "formTitle"), subtitle: translate(lang, "formSubtitle"), fields: ["name", "gender", "dob", "tob", "pob"], questions: [] },
];

export type AnyKundliPage = { slug: string; path: string; label: string; admin: string; kind: "kundli" | "matching" };
export const ALL_KUNDLI_PAGES: AnyKundliPage[] = [
  { slug: KUNDLI_GEN_SLUG, path: KUNDLI_GEN_PATH, label: "Free Kundli", admin: "/admin/kundli", kind: "kundli" },
  ...KUNDLI_PAGES.map((p): AnyKundliPage => ({ slug: p.slug, path: p.path, label: p.label, admin: p.slug === KUNDLI_SLUG ? "/admin/kundli-matching" : `/admin/kundli-matching/${p.slug}`, kind: "matching" })),
];

/** The matching form as two person forms, which is what the result page and the validation work with. */
export const matchToForms = (m: MatchForm): FormDef[] => [
  { id: "m1", title: m.person1Title, subtitle: "", fields: m.fields, questions: [] },
  { id: "m2", title: m.person2Title, subtitle: "", fields: m.fields, questions: m.questions },
];

