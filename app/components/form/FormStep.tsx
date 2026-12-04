import { useT } from "~/lib/i18n";
import type { BirthDetails, FormDef } from "~/lib/types";
import type { BirthErrors } from "./BirthFields";
import { DatePicker } from "./DatePicker";
import { Field, Segmented } from "./Field";
import { TimeField } from "./TimeField";
import { PlaceInput } from "./PlaceInput";
import { QuestionField } from "./QuestionField";

/** The inside of one admin-built form: the preset birth fields it asks for (in the order the admin added them), then its
 *  extra questions. Used by the public page and, with empty values, by the live preview in the admin. */
export function FormStepFields({
  form,
  prefix,
  birth,
  onBirth,
  errors = {},
  answers,
  onAnswer,
  answerErrors = {},
  compact = false,
}: {
  form: FormDef;
  prefix: string;
  birth: BirthDetails;
  onBirth: (b: BirthDetails) => void;
  errors?: BirthErrors;
  answers: Record<string, string>;
  onAnswer: (name: string, v: string) => void;
  answerErrors?: Record<string, string>;
  /** For narrow cards: two columns at every width (date and time share a row) */
  compact?: boolean;
}) {
  const t = useT();
  const set = <K extends keyof BirthDetails>(k: K, v: BirthDetails[K]) => onBirth({ ...birth, [k]: v });
  const wide = compact ? "col-span-2" : "sm:col-span-2";
  const has = (k: string) => (form.fields as string[]).includes(k);

  return (
    <div className={compact ? "grid grid-flow-dense grid-cols-2 gap-4" : "grid gap-4 sm:grid-cols-2"}>
      {form.fields.map((k) => {
        switch (k) {
          case "name":
            return (
              <Field key={k} id={`${prefix}-name`} label={t("name")} error={errors.name} className={wide}>
                {(a) => <input {...a} className="field" value={birth.name} maxLength={100} autoComplete={compact ? "off" : "name"} placeholder={t("namePh")} onChange={(e) => set("name", e.target.value)} />}
              </Field>
            );
          case "gender":
            return (
              <div key={k} className={`flex flex-col gap-1.5 ${wide}`}>
                <span id={`${prefix}-gender-label`} className="text-[0.8rem] font-semibold text-mist">
                  {t("gender")}
                </span>
                <Segmented
                  name={`${prefix}-gender`}
                  labelledBy={`${prefix}-gender-label`}
                  value={birth.gender}
                  invalid={!!errors.gender}
                  onChange={(v) => set("gender", v)}
                  options={[
                    { value: "male", label: t("male") },
                    { value: "female", label: t("female") },
                    { value: "other", label: t("other") },
                  ]}
                />
                {errors.gender && <p role="alert" className="text-xs font-semibold text-ember">{errors.gender}</p>}
              </div>
            );
          case "dob":
            return (
              <Field key={k} id={`${prefix}-dob`} label={t("dob")} error={errors.dob} className={has("tob") ? "" : wide}>
                {(a) => <DatePicker id={a.id} value={birth.dob} invalid={a["aria-invalid"]} describedBy={a["aria-describedby"]} onChange={(dob) => set("dob", dob)} />}
              </Field>
            );
          case "tob":
            return (
              <Field key={k} id={`${prefix}-tob`} label={t("tob")} error={errors.tob} className={has("dob") ? "" : wide}>
                {(a) => <TimeField a={a} value={birth.tob} onChange={(tob) => set("tob", tob)} />}
              </Field>
            );
          case "pob":
            return (
              <Field key={k} id={`${prefix}-pob`} label={t("pob")} error={errors.place} hint={t("pobHint")} className={wide}>
                {(a) => <PlaceInput id={a.id} value={birth.place} invalid={a["aria-invalid"]} describedBy={a["aria-describedby"]} onChange={(v) => set("place", v)} />}
              </Field>
            );
        }
      })}
      {form.questions.map((q) => (
        <QuestionField key={q.name || q.label} idPrefix={`${prefix}-`} f={q} value={answers[q.name] ?? ""} onChange={(v) => onAnswer(q.name, v)} error={answerErrors[q.name]} className={wide} />
      ))}
    </div>
  );
}
