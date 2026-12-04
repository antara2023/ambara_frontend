import { Field } from "~/components/form/Field";
import { emptyBirth } from "~/components/form/BirthFields";
import { MatchingFields } from "~/components/form/MatchingFields";
import { useT } from "~/lib/i18n";
import type { FormDef, MatchForm } from "~/lib/types";
import { FieldPicker, QuestionsEditor } from "./FormsBuilder";

const NOOP = () => {};

/** Builds the Kundli-matching form: one heading, a title for each of the two people, the birth fields both people are asked
 *  (picked with +), the questions asked once, and the button text. The preview on the right shows it side by side. */
export function MatchBuilder({ match, onChange }: { match: MatchForm; onChange: (m: MatchForm) => void }) {
  const t = useT();
  const set = <K extends keyof MatchForm>(k: K, v: MatchForm[K]) => onChange({ ...match, [k]: v });
  // FieldPicker works on a form; the matching form has the same fields
  const asForm: FormDef = { id: "match", title: match.title, subtitle: match.subtitle, fields: match.fields, questions: match.questions };
  const empty = match.fields.length === 0 && match.questions.length === 0;

  return (
    <div className="panel p-5 sm:p-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="grid min-w-0 gap-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="mf-title" label="Form heading" hint="e.g. Your birth details">
              {(a) => <input {...a} className="field" value={match.title} onChange={(e) => set("title", e.target.value)} />}
            </Field>
            <Field id="mf-sub" label="Form subtitle" hint="The small line under the heading (optional)">
              {(a) => <input {...a} className="field" value={match.subtitle} onChange={(e) => set("subtitle", e.target.value)} />}
            </Field>
            <Field id="mf-p1" label="First person's title">
              {(a) => <input {...a} className="field" value={match.person1Title} onChange={(e) => set("person1Title", e.target.value)} />}
            </Field>
            <Field id="mf-p2" label="Second person's title">
              {(a) => <input {...a} className="field" value={match.person2Title} onChange={(e) => set("person2Title", e.target.value)} />}
            </Field>
            <Field id="mf-btn" label="Button text" className="md:col-span-2">
              {(a) => <input {...a} className="field" value={match.buttonLabel} onChange={(e) => set("buttonLabel", e.target.value)} />}
            </Field>
          </div>

          <FieldPicker form={asForm} onChange={(f) => set("fields", f.fields)} />
          <p className="-mt-3 text-xs text-haze">Both people are asked these same details.</p>

          <div>
            <h4 className="mb-1 text-sm font-semibold text-star">Extra questions</h4>
            <p className="mb-3 text-xs text-haze">Asked once, below both people. Every question is required, and the answers are sent to the AI.</p>
            <QuestionsEditor idp="match" questions={match.questions} onChange={(q) => set("questions", q)} />
          </div>
        </div>

        <aside className="min-w-0 xl:sticky xl:top-24 xl:self-start" aria-label="Preview of the matching form">
          <p className="eyebrow mb-2">Preview</p>
          <div className="panel max-h-[40rem] overflow-y-auto p-4 text-[0.92em]">
            {/* Only the content is inert (not clickable); the box itself must stay scrollable */}
            <div inert aria-hidden>
            <h5 className="font-display text-lg font-semibold text-star">{match.title || "Form heading"}</h5>
            {match.subtitle && <p className="mt-1 text-xs text-mist">{match.subtitle}</p>}
            <div className="mt-4">
              {empty ? (
                <p className="rounded-xl border border-dashed border-fg/15 p-4 text-center text-xs text-haze">Click + beside a birth detail, or add a question, and both people appear here side by side.</p>
              ) : (
                <MatchingFields match={match} prefix="mpv" people={[emptyBirth, emptyBirth]} onPerson={NOOP} answers={{}} onAnswer={NOOP} />
              )}
            </div>
            <div className="mt-5 rounded-full bg-gradient-to-r from-gold-soft to-gold px-4 py-2 text-center text-sm font-semibold text-on-gold">{match.buttonLabel || t("calculate")}</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
