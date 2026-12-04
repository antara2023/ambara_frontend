import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Lock, Sparkles } from "lucide-react";
import { birthToParams } from "~/lib/birth";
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
export function DynamicForm({ slug, lang, forms }: { slug: string; lang: Lang; forms: FormDef[] }) {
  const t = useT();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const saved = useAppSelector((s) => s.birth.saved);
  const hydrated = useAppSelector((s) => s.birth.hydrated);

  // For every form: which person it is about (0 = visitor, 1 = partner), or -1 when it only has questions
  const personOf = useMemo(() => {
    let n = -1;
    return forms.map((f) => (isPersonForm(f) ? ++n : -1));
  }, [forms]);

  const [people, setPeople] = useState<BirthDetails[]>([emptyBirth, emptyBirth]);
  const [errors, setErrors] = useState<BirthErrors>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const touched = useRef(false);

  const form = forms[Math.min(step, forms.length - 1)];
  const person = personOf[Math.min(step, forms.length - 1)];
  const last = step >= forms.length - 1;

  // Pre-fill the visitor's own details with what is saved on this device, unless they already started typing
  const firstPerson = forms.find(isPersonForm);
  useEffect(() => {
    if (hydrated && saved && firstPerson && !touched.current) setPeople((p) => [{ ...emptyBirth, ...pickFields(saved, firstPerson.fields) }, p[1]]);
  }, [hydrated, saved, firstPerson]);

  const validate = () => {
    const errs = person >= 0 ? validatePerson(people[person], form.fields, lang) : {};
    const qerrs: Record<string, string> = {};
    for (const q of form.questions) if (!String(answers[q.name] ?? "").trim()) qerrs[q.name] = t("required");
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
    navigate(`${withLang(lang, `/calculators/${slug}/result`)}?${birthToParams(visitor, answers, partner)}`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (person === 0) dispatch(birthSaved({ ...(saved ?? emptyBirth), ...Object.fromEntries(Object.entries(pickFields(people[0], form.fields)).filter(([, v]) => v)) } as BirthDetails));
    if (last) return finish();
    setDir(1);
    setStep(step + 1);
    setErrors({});
    setAnswerErrors({});
  };

  const back = () => {
    setDir(-1);
    setStep(step - 1);
    setErrors({});
    setAnswerErrors({});
  };

  const onBirth = (b: BirthDetails) => {
    touched.current = true;
    setPeople((p) => p.map((x, i) => (i === person ? b : x)));
    if (Object.keys(errors).length) setErrors(validatePerson(b, form.fields, lang));
  };

  return (
    <div className="panel relative overflow-hidden p-5 sm:p-7">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-aurora/20 blur-3xl" />

      <div className="relative mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-star">{form.title}</h2>
          {form.subtitle && <p className="mt-1 text-sm text-mist">{form.subtitle}</p>}
        </div>
        {forms.length > 1 && (
          <ol className="flex shrink-0 items-center gap-1.5" aria-label="Steps">
            {forms.map((f, i) => (
              <li key={f.id} aria-current={i === step ? "step" : undefined} className={`h-1.5 rounded-full transition-all duration-500 ${i === step ? "w-7 bg-gold" : i < step ? "w-3 bg-gold/60" : "w-3 bg-fg/15"}`} />
            ))}
          </ol>
        )}
      </div>

      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.form key={form.id} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} onSubmit={submit} noValidate className="relative">
          <FormStepFields
            form={form}
            prefix={`s${step}`}
            birth={person >= 0 ? people[person] : emptyBirth}
            onBirth={onBirth}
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
            <div className="flex items-center gap-2">
              {step > 0 && (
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
