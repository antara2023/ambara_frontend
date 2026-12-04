// Admin-built forms: which preset birth fields exist, who a form is about, what the calculation needs from them.
import { isFutureDob, isValidDob } from "./birth";
import { translate } from "./i18n";
import { FORM_NEEDS, formOf } from "./western";
import type { BirthDetails, BirthFieldKey, CustomField, FormDef, Lang, MatchForm } from "./types";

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
  forms.filter(isPersonForm).map((f) => ({ name: f.fields.includes("name"), time: f.fields.includes("tob"), place: f.fields.includes("pob") }));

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
  dob: b.dob,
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

/** Starting text of a new Kundli-matching form (all editable). */
export const defaultMatchForm = (lang: Lang): MatchForm => ({
  title: translate(lang, "formTitle"),
  subtitle: translate(lang, "formSubtitle"),
  person1Title: "Person 1 (Boy)",
  person2Title: "Person 2 (Girl)",
  buttonLabel: "Match Kundli",
  fields: [],
  questions: [],
});

/** The matching form as two person forms, which is what the result page and the validation work with. */
export const matchToForms = (m: MatchForm): FormDef[] => [
  { id: "m1", title: m.person1Title, subtitle: "", fields: m.fields, questions: [] },
  { id: "m2", title: m.person2Title, subtitle: "", fields: m.fields, questions: m.questions },
];
