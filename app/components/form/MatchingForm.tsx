import { useState } from "react";
import { useNavigate } from "react-router";
import { Heart, Lightbulb, Lock } from "lucide-react";
import { birthToParams, useEditPrefill } from "~/lib/birth";
import { pickFields, validatePerson } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { withLang } from "~/lib/lang";
import type { BirthDetails, Lang, MatchForm } from "~/lib/types";
import { useToast } from "~/components/ui/Toaster";
import { emptyBirth, type BirthErrors } from "./BirthFields";
import { MatchingFields } from "./MatchingFields";

/** Kundli-matching form: both people side by side on one page, then a single button. Person 1 is the visitor, person 2 the
 *  partner (that is how the backend reads a two-person request). */
export function MatchingForm({ lang, match, resultPath = "/kundli-matching/result" }: { lang: Lang; match: MatchForm; resultPath?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const toast = useToast();

  const edit = useEditPrefill();

  const [people, setPeople] = useState<BirthDetails[]>([edit?.birth ?? emptyBirth, edit?.partner ?? emptyBirth]);
  const [errors, setErrors] = useState<BirthErrors[]>([{}, {}]);
  const [answers, setAnswers] = useState<Record<string, string>>(edit?.answers ?? {});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = people.map((p) => validatePerson(p, match.fields, lang));
    const qerrs: Record<string, string> = {};
    for (const q of match.questions) if (!String(answers[q.name] ?? "").trim()) qerrs[q.name] = t("required");
    setErrors(errs);
    setAnswerErrors(qerrs);
    if (errs.some((x) => Object.keys(x).length) || Object.keys(qerrs).length) {
      toast.error(t("errFixForm"));
      return;
    }
    const [a, b] = people.map((p) => pickFields(p, match.fields));
    navigate(`${withLang(lang, resultPath)}?${birthToParams(a, answers, b)}`);
  };

  return (
    <div className="grid gap-4">
    {match.intro && (
      <p className="flex gap-3 rounded-2xl border border-fg/10 bg-fg/[0.04] p-4 text-sm leading-relaxed text-mist">
        <Lightbulb size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden /> {match.intro}
      </p>
    )}
    <div className="panel relative overflow-hidden p-5 sm:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-aurora/20 blur-3xl" />
      <div className="relative mb-6">
        <h2 className="font-display text-2xl font-semibold text-star">{match.title}</h2>
        {match.subtitle && <p className="mt-1 text-sm text-mist">{match.subtitle}</p>}
      </div>
      <form onSubmit={submit} noValidate className="relative">
        <MatchingFields
          match={match}
          prefix="mt"
          people={people}
          onPerson={(i, b) => {
            setPeople((p) => p.map((x, j) => (j === i ? b : x)));
            if (errors[i] && Object.keys(errors[i]).length) setErrors((es) => es.map((x, j) => (j === i ? validatePerson(b, match.fields, lang) : x)));
          }}
          errors={errors}
          answers={answers}
          onAnswer={(name, v) => {
            setAnswers((s) => ({ ...s, [name]: v }));
            if (answerErrors[name]) setAnswerErrors((s) => ({ ...s, [name]: "" }));
          }}
          answerErrors={answerErrors}
        />
        <div className="mt-7 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-xs text-haze">
            <Lock size={13} /> {t("privacyNote")}
          </p>
          <button type="submit" className="btn-primary w-full sm:w-auto">
            <Heart size={17} /> {match.buttonLabel || t("calculate")}
          </button>
        </div>
      </form>
    </div>
    </div>
  );
}
