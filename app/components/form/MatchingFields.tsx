import { User } from "lucide-react";
import type { BirthDetails, FormDef, MatchForm } from "~/lib/types";
import type { BirthErrors } from "./BirthFields";
import { FormStepFields } from "./FormStep";

const personForm = (m: MatchForm, i: number): FormDef => ({ id: `m${i + 1}`, title: "", subtitle: "", fields: m.fields, questions: [] });

/** The Kundli-matching layout: both people side by side (stacked on a phone), each asked the same birth fields, then the
 *  shared questions once underneath. Used by the public page and, with empty values, by the preview in the admin. */
export function MatchingFields({
  match,
  prefix,
  people,
  onPerson,
  errors = [{}, {}],
  answers,
  onAnswer,
  answerErrors = {},
}: {
  match: MatchForm;
  prefix: string;
  people: BirthDetails[];
  onPerson: (i: number, b: BirthDetails) => void;
  errors?: BirthErrors[];
  answers: Record<string, string>;
  onAnswer: (name: string, v: string) => void;
  answerErrors?: Record<string, string>;
}) {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <section key={i} aria-label={i ? match.person2Title : match.person1Title} className="rounded-2xl border border-fg/10 bg-fg/[0.03] p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
                <User size={17} />
              </span>
              <h3 className="font-display text-base font-semibold text-star">{(i ? match.person2Title : match.person1Title) || `Person ${i + 1}`}</h3>
            </div>
            <FormStepFields compact form={personForm(match, i)} prefix={`${prefix}${i + 1}`} birth={people[i]} onBirth={(b) => onPerson(i, b)} errors={errors[i]} answers={{}} onAnswer={() => {}} />
          </section>
        ))}
      </div>
      {match.questions.length > 0 && (
        <div className="mt-4">
          <FormStepFields form={{ id: "mq", title: "", subtitle: "", fields: [], questions: match.questions }} prefix={`${prefix}q`} birth={people[0]} onBirth={() => {}} answers={answers} onAnswer={onAnswer} answerErrors={answerErrors} />
        </div>
      )}
    </div>
  );
}
