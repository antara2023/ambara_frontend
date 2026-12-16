import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Lock, Sparkles } from "lucide-react";
import { birthToParams, useEditPrefill } from "~/lib/birth";
import { isPersonForm, pickFields, validatePerson } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { withLang } from "~/lib/lang";
import type { BirthDetails, FormDef, Lang } from "~/lib/types";
import { useAppDispatch, useAppSelector } from "~/store";
import { birthSaved } from "~/store/birthSlice";
import { useToast } from "~/components/ui/Toaster";
import { emptyBirth, type BirthErrors } from "./BirthFields";
import { FormStepFields } from "./FormStep";

const slide = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir * -40 }),
};

/** The calculator form when the admin built it: one step per form, each with its own heading and subtitle. The first form
 *  that asks for birth details is the visitor, the second one a partner; extra questions of every form become the answers. */
export function DynamicForm({ slug, lang, forms, resultPath }: { slug: string; lang: Lang; forms: FormDef[]; resultPath?: string }) {
  const t = useT();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const saved = useAppSelector((s) => s.birth.saved);
  const edit = useEditPrefill();

  // For every form: which person it is about (0 = visitor, 1 = partner), or -1 when it only has questions
  const personOf = useMemo(() => {
    let n = -1;
    return forms.map((f) => (isPersonForm(f) ? ++n : -1));
  }, [forms]);

  // The visitor's form and the partner's form come one after the other: show them together as one step (side by side on a
  // wide screen). Every other form is its own step.
  const steps = useMemo(() => {
    const out: number[][] = [];
    for (let i = 0; i < forms.length; i++) {
      if (personOf[i] === 0 && personOf[i + 1] === 1) out.push([i, ++i]);
      else out.push([i]);
    }
    return out;
  }, [forms, personOf]);

  const [people, setPeople] = useState<BirthDetails[]>([edit?.birth ?? emptyBirth, edit?.partner ?? emptyBirth]);
  const [errors, setErrors] = useState<Record<number, BirthErrors>>({}); // by person (0 = visitor, 1 = partner)
  const [answers, setAnswers] = useState<Record<string, string>>(edit?.answers ?? {});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const touched = useRef(false);

  const at = Math.min(step, steps.length - 1);
  const stepForms = steps[at].map((i) => forms[i]);
  const together = stepForms.length > 1;
  const last = at >= steps.length - 1;

  // The form starts empty; it is only filled in when the visitor came here with "Edit details"

  const validate = () => {
    const errs: Record<number, BirthErrors> = {};
    const qerrs: Record<string, string> = {};
    for (const i of steps[at]) {
      const f = forms[i];
      const p = personOf[i];
      if (p >= 0) {
        const e = validatePerson(people[p], f.fields, lang);
        if (Object.keys(e).length) errs[p] = e;
      }
      for (const q of f.questions) if (!String(answers[q.name] ?? "").trim()) qerrs[q.name] = t("required");
    }
    setErrors(errs);
    setAnswerErrors(qerrs);
    if (Object.keys(errs).length || Object.keys(qerrs).length) {
      toast.error(t("errFixForm"));
      return false;
    }
    return true;
  };

  const finish = () => {
    const [f0, f1] = forms.filter(isPersonForm);
    const visitor = pickFields(people[0], f0.fields);
    const partner = f1 ? pickFields(people[1], f1.fields) : undefined;
    navigate(`${withLang(lang, resultPath ?? `/calculators/${slug}/result`)}?${birthToParams(visitor, answers, partner)}`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const visitorForm = steps[at].map((i) => (personOf[i] === 0 ? forms[i] : null)).find(Boolean);
    if (visitorForm) dispatch(birthSaved({ ...(saved ?? emptyBirth), ...Object.fromEntries(Object.entries(pickFields(people[0], visitorForm.fields)).filter(([, v]) => v)) } as BirthDetails));
    if (last) return finish();
    setDir(1);
    setStep(at + 1);
    setErrors({});
    setAnswerErrors({});
  };

  const back = () => {
    setDir(-1);
    setStep(at - 1);
    setErrors({});
    setAnswerErrors({});
  };

  const onBirth = (p: number, f: FormDef, b: BirthDetails) => {
    touched.current = true;
    setPeople((all) => all.map((x, i) => (i === p ? b : x)));
    if (errors[p]) setErrors((e) => ({ ...e, [p]: validatePerson(b, f.fields, lang) }));
  };

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-aurora/20 blur-3xl" />

      <div className="relative mb-6 flex items-start justify-between gap-4">
        <div>
          {!together && (
            <>
              <h2 className="font-display text-2xl font-semibold text-star">{stepForms[0].title}</h2>
              {stepForms[0].subtitle && <p className="mt-1 text-sm text-mist">{stepForms[0].subtitle}</p>}
            </>
          )}
        </div>
        {steps.length > 1 && (
          <ol className="flex shrink-0 items-center gap-1.5" aria-label="Steps">
            {steps.map((s, i) => (
              <li key={forms[s[0]].id} aria-current={i === at ? "step" : undefined} className={`h-1.5 rounded-full transition-all duration-500 ${i === at ? "w-7 bg-gold" : i < at ? "w-3 bg-gold/60" : "w-3 bg-fg/15"}`} />
            ))}
          </ol>
        )}
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.form key={stepForms.map((f) => f.id).join("-")} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} onSubmit={submit} noValidate className="relative">
          <div className={together ? "flex flex-col gap-5 md:flex-row md:items-start" : undefined}>
            {steps[at].map((fi) => {
              const f = forms[fi];
              const p = personOf[fi];
              const fields = (
                <FormStepFields
                  form={f}
                  prefix={`s${at}f${fi}`}
                  compact={together}
                  birth={p >= 0 ? people[p] : emptyBirth}
                  onBirth={(b) => onBirth(p, f, b)}
                  errors={p >= 0 ? errors[p] : undefined}
                  answers={answers}
                  onAnswer={(name, v) => {
                    setAnswers((s) => ({ ...s, [name]: v }));
                    if (answerErrors[name]) setAnswerErrors((s) => ({ ...s, [name]: "" }));
                  }}
                  answerErrors={answerErrors}
                />
              );
              return together ? (
                <section key={f.id} className="min-w-0 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4 sm:p-5 md:flex-1">
                  <h3 className="font-display text-lg font-semibold text-star">{f.title}</h3>
                  {f.subtitle && <p className="mb-4 mt-1 text-sm text-mist">{f.subtitle}</p>}
                  {fields}
                </section>
              ) : (
                <div key={f.id}>{fields}</div>
              );
            })}
          </div>
          <div className="mt-7 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-haze">
              <Lock size={13} /> {t("privacyNote")}
            </p>
            <div className="flex items-center gap-2">
              {at > 0 && (
                <button type="button" className="btn-ghost" onClick={back}>
                  <ArrowLeft size={17} /> {t("back")}
                </button>
              )}
              <button type="submit" className="btn-primary w-full sm:w-auto">
                {last ? t("calculate") : t("next")} {last ? <Sparkles size={17} /> : <ArrowRight size={18} />}
              </button>
            </div>
          </div>
        </motion.form>
      </AnimatePresence>
    </div>
  );
}
