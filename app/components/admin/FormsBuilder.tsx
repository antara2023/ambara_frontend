import { ArrowDown, ArrowUp, Check, Plus, Trash2, Wand2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { autoKey, BIRTH_FIELDS, fieldLabel, isPersonForm, newFormId } from "~/lib/forms";
import { translate, useT } from "~/lib/i18n";
import type { BirthFieldKey, CustomField, FormDef, Lang } from "~/lib/types";
import { Field } from "~/components/form/Field";
import { FormStepFields } from "~/components/form/FormStep";
import { emptyBirth } from "~/components/form/BirthFields";
import { ListEditor } from "./ListEditor";

const NOOP = () => {};
const move = <T,>(list: T[], i: number, d: number) => {
  const next = [...list];
  const [x] = next.splice(i, 1);
  next.splice(i + d, 0, x);
  return next;
};

/** Builds the calculator's forms: any number of steps, each with its own heading and subtitle, the preset birth fields
 *  picked with a plus button, and its own extra questions. Every form has a small live preview on the right. */
export function FormsBuilder({
  forms,
  onChange,
  lang,
  legacyQuestions = 0,
  onConvertDefault,
  fieldHint,
}: {
  forms: FormDef[];
  onChange: (forms: FormDef[]) => void;
  lang: Lang;
  /** Extra questions an older calculator already has (kept until its forms are customised) */
  legacyQuestions?: number;
  /** Turns the standard form of an older calculator into editable forms */
  onConvertDefault?: () => void;
  /** Replaces the standard line under "Birth details" (for calculators that do not need the date of birth) */
  fieldHint?: string;
}) {
  const update = (i: number, f: FormDef) => onChange(forms.map((x, j) => (j === i ? f : x)));

  // Every new form starts with a heading and subtitle that the admin can edit
  const addForm = () =>
    onChange([...forms, { id: newFormId(), title: translate(lang, "formTitle"), subtitle: translate(lang, "formSubtitle"), fields: [], questions: [] }]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="mb-1 font-semibold text-star">Forms</h2>
          <p className="max-w-2xl text-sm text-mist">
            Each form is one step on the calculator page. Give it a heading, click <b className="text-star">+</b> beside the birth details you want to ask, and add any extra questions.
          </p>
        </div>
        <button className="btn-primary !py-2" onClick={addForm}>
          <Plus size={16} /> Add form
        </button>
      </div>

      {forms.length === 0 && (
        <div className="panel p-6 text-sm text-mist">
          <p>
            <b className="text-star">No custom forms yet.</b> Visitors will see the standard form: name, gender, date, time and place of birth
            {legacyQuestions > 0 ? `, then the ${legacyQuestions} extra question${legacyQuestions > 1 ? "s" : ""} this calculator already has` : ""}.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn-ghost" onClick={addForm}>
              <Plus size={16} /> Build a form
            </button>
            {onConvertDefault && (
              <button className="btn-ghost" onClick={onConvertDefault}>
                <Wand2 size={16} /> Start from the standard form
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-6">
        <AnimatePresence initial={false}>
          {forms.map((f, i) => (
            <motion.div key={f.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="panel p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-semibold text-star">Form {i + 1}</h3>
                </div>
                <div className="flex gap-1">
                  <button className="btn-ghost !p-1.5" disabled={i === 0} onClick={() => onChange(move(forms, i, -1))} aria-label="Move form up">
                    <ArrowUp size={14} />
                  </button>
                  <button className="btn-ghost !p-1.5" disabled={i === forms.length - 1} onClick={() => onChange(move(forms, i, 1))} aria-label="Move form down">
                    <ArrowDown size={14} />
                  </button>
                  <button className="btn-ghost !p-1.5 text-ember" onClick={() => onChange(forms.filter((_, j) => j !== i))} aria-label="Delete form">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="grid min-w-0 gap-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field id={`f${i}-title`} label="Form heading" hint="e.g. Your birth details">
                      {(a) => <input {...a} className="field" value={f.title} onChange={(e) => update(i, { ...f, title: e.target.value })} />}
                    </Field>
                    <Field id={`f${i}-sub`} label="Form subtitle" hint="The small line under the heading (optional)">
                      {(a) => <input {...a} className="field" value={f.subtitle} onChange={(e) => update(i, { ...f, subtitle: e.target.value })} />}
                    </Field>
                  </div>

                  <FieldPicker form={f} onChange={(next) => update(i, next)} hint={fieldHint} />

                  <div>
                    <h4 className="mb-1 text-sm font-semibold text-star">Extra questions</h4>
                    <p className="mb-3 text-xs text-haze">Every question is required, and the answers are sent to the AI.</p>
                    <QuestionsEditor idp={f.id} questions={f.questions} onChange={(questions) => update(i, { ...f, questions })} />
                  </div>
                </div>

                <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start" aria-label={`Preview of form ${i + 1}`}>
                  <p className="eyebrow mb-2">Preview</p>
                  <FormPreview form={f} lang={lang} last={i === forms.length - 1} />
                </aside>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {forms.length > 0 && (
        <button className="btn-ghost mt-5" onClick={addForm}>
          <Plus size={16} /> Add form
        </button>
      )}
    </div>
  );
}

/** Birth details: the ones still available (click + to add) and the ones in the form, in order, with remove. */
/** `required`: fields that must stay in the form (shown with a Required tag and no remove button). `hide`: fields not offered. */
export function FieldPicker({ form, onChange, required = [], hide = [], hint }: { form: FormDef; onChange: (f: FormDef) => void; required?: BirthFieldKey[]; hide?: BirthFieldKey[]; hint?: string }) {
  const left = BIRTH_FIELDS.filter((b) => !form.fields.includes(b.key) && !hide.includes(b.key));
  const set = (fields: BirthFieldKey[]) => onChange({ ...form, fields });
  return (
    <div>
      <h4 className="mb-1 text-sm font-semibold text-star">Birth details</h4>
      <p className="mb-3 text-xs text-haze">{hint ?? "Click + to add a field to this form. The date of birth is needed in every form that asks for birth details."}</p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Fields you can add">
        {left.map((b) => (
          <button key={b.key} type="button" onClick={() => set([...form.fields, b.key])} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-fg/25 px-3 py-1.5 text-sm font-semibold text-mist transition-colors hover:border-gold hover:text-gold">
            <Plus size={14} /> {b.label}
          </button>
        ))}
        {left.length === 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs text-haze">
            <Check size={14} /> Every field has been added
          </span>
        )}
      </div>

      {form.fields.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {form.fields.map((k, i) => (
            <li key={k} className="flex items-center justify-between gap-2 rounded-xl border border-fg/10 bg-fg/[0.03] px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-star">
                {fieldLabel(k)}
                {required.includes(k) && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[0.68rem] font-semibold text-gold">Required</span>}
              </span>
              <span className="flex gap-1">
                <button type="button" className="btn-ghost !p-1.5" disabled={i === 0} onClick={() => set(move(form.fields, i, -1))} aria-label={`Move ${fieldLabel(k)} up`}>
                  <ArrowUp size={13} />
                </button>
                <button type="button" className="btn-ghost !p-1.5" disabled={i === form.fields.length - 1} onClick={() => set(move(form.fields, i, 1))} aria-label={`Move ${fieldLabel(k)} down`}>
                  <ArrowDown size={13} />
                </button>
                {!required.includes(k) && (
                  <button type="button" className="btn-ghost !p-1.5 text-ember" onClick={() => set(form.fields.filter((x) => x !== k))} aria-label={`Remove ${fieldLabel(k)}`}>
                    <X size={13} />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function QuestionsEditor({ idp, questions, onChange }: { idp: string; questions: CustomField[]; onChange: (q: CustomField[]) => void }) {
  return (
    <ListEditor<CustomField>
      items={questions}
      onChange={onChange}
      empty={{ name: "", label: "", type: "text", placeholder: "", options: [] }}
      addLabel="Add question"
      render={(f, upd, qi) => (
        <div className="grid gap-3 md:grid-cols-2">
          <Field id={`${idp}-ql-${qi}`} label="Question shown to the visitor">
            {(a) => (
              <input
                {...a}
                className="field"
                value={f.label}
                // The key follows the question until the admin edits it by hand
                onChange={(e) => upd({ ...f, label: e.target.value, name: !f.name || f.name === autoKey(f.label) ? autoKey(e.target.value) : f.name })}
              />
            )}
          </Field>
          <Field id={`${idp}-qn-${qi}`} label="Key (no spaces)" hint="Filled in for you; it labels the answer for the AI">
            {(a) => <input {...a} className="field" value={f.name} onChange={(e) => upd({ ...f, name: e.target.value.replace(/\s+/g, "") })} />}
          </Field>
          <Field id={`${idp}-qt-${qi}`} label="Answer type">
            {(a) => (
              <select {...a} className="field" value={f.type} onChange={(e) => upd({ ...f, type: e.target.value as CustomField["type"] })}>
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="select">Dropdown</option>
              </select>
            )}
          </Field>
          {f.type === "select" ? (
            <Field id={`${idp}-qo-${qi}`} label="Options (one per line)">
              {(a) => <textarea {...a} rows={3} className="field" value={(f.options || []).join("\n")} onChange={(e) => upd({ ...f, options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} />}
            </Field>
          ) : (
            <Field id={`${idp}-qp-${qi}`} label="Placeholder">
              {(a) => <input {...a} className="field" value={f.placeholder || ""} onChange={(e) => upd({ ...f, placeholder: e.target.value })} />}
            </Field>
          )}
        </div>
      )}
    />
  );
}

/** How the form looks to a visitor. Not interactive. */
function FormPreview({ form, lang, last }: { form: FormDef; lang: Lang; last: boolean }) {
  const t = useT();
  const empty = form.fields.length === 0 && form.questions.length === 0;
  return (
    <div className="panel max-h-[34rem] overflow-y-auto p-4 text-[0.92em]">
      <div inert aria-hidden>
      <h5 className="font-display text-lg font-semibold text-star">{form.title || "Form heading"}</h5>
      {form.subtitle && <p className="mt-1 text-xs text-mist">{form.subtitle}</p>}
      <div className="mt-4">
        {empty ? (
          <p className="rounded-xl border border-dashed border-fg/15 p-4 text-center text-xs text-haze">Click + beside a birth detail, or add a question, and it appears here.</p>
        ) : (
          <FormStepFields form={form} prefix={`pv-${form.id}`} birth={emptyBirth} onBirth={NOOP} answers={{}} onAnswer={NOOP} />
        )}
      </div>
      <div className="mt-5 rounded-full bg-gradient-to-r from-gold-soft to-gold px-4 py-2 text-center text-sm font-semibold text-on-gold">{last ? translate(lang, "calculate") : t("next")}</div>
      </div>
    </div>
  );
}
