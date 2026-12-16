import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { CalculatorAdmin, Faq, FormDef, Lang, Listing, MatchForm } from "~/lib/types";
import { defaultKundliForms, defaultMatchForm, fieldLabel, KUNDLI_GEN_PATH, KUNDLI_GEN_SLUG, KUNDLI_REQUIRED, KUNDLI_SLUG, kundliPage, isPersonForm, legacyToForms, MATCH_MAX_SCORE, matchRequired } from "~/lib/forms";
import { FORM_NEEDS, formOf, WESTERN_TYPES } from "~/lib/western";
import { FormsBuilder } from "~/components/admin/FormsBuilder";
import { MatchBuilder } from "~/components/admin/MatchBuilder";
import { ListEditor } from "~/components/admin/ListEditor";
import { SplitPane } from "~/components/admin/SplitPane";
import { buildSlugIndex } from "~/lib/links";
import { DOC_CATEGORIES } from "~/lib/docCatalog";
import { errorMessage, useAdminCreateMutation, useAdminDeleteMutation, useAdminGetQuery, useAdminUpdateMutation } from "~/store/api";
import { Article } from "~/components/content/Article";
import { Field } from "~/components/form/Field";
import { useToast } from "~/components/ui/Toaster";

type Draft = Pick<
  CalculatorAdmin,
  "calculatorId" | "name" | "slug" | "lang" | "category" | "isActive" | "seo" | "hero" | "contentMarkdown" | "faqs" | "prompt" | "customFields" | "relatedCalculators" | "compute"
> & { listing: Listing; forms: FormDef[]; formMode: "standard" | "matching" | "kundli"; matchForm: MatchForm };

const EMPTY: Draft = {
  calculatorId: "",
  name: "",
  slug: "",
  lang: "en",
  category: "",
  isActive: true,
  seo: { metaTitle: "", metaDescription: "" },
  hero: { h1: "", subtitle: "" },
  contentMarkdown: "",
  faqs: [],
  prompt: "",
  customFields: [],
  relatedCalculators: [],
  compute: { chartEndpoint: "planet-detail", calculatorType: "generic" },
  listing: { group: "", sortOrder: 0, shortDescription: "", icon: "", hubCategory: "" },
  forms: [],
  formMode: "standard",
  matchForm: defaultMatchForm("en"),
};

const normMatch = (m?: MatchForm, slug = KUNDLI_SLUG): MatchForm => {
  const d = defaultMatchForm("en", slug);
  // A matching form nobody has set up yet (all empty) starts from the default text
  if (!m || !(m.title || m.fields?.length)) return d;
  const hasBands = !!m.bands?.length;
  return {
    title: m.title ?? d.title,
    subtitle: m.subtitle ?? d.subtitle,
    person1Title: m.person1Title ?? d.person1Title,
    person2Title: m.person2Title ?? d.person2Title,
    buttonLabel: m.buttonLabel ?? d.buttonLabel,
    // The matching form asks no gender and no extra questions
    fields: (m.fields || []).filter((f) => f !== "gender"),
    questions: [],
    // Older matching forms have no messages yet: start them from the default text
    intro: hasBands ? m.intro ?? "" : d.intro,
    bands: hasBands
      ? m.bands.map((b) => ({ from: Number(b.from) || 0, headline: b.headline || "", subline: b.subline || "", description: b.description || "", working: b.working || "", careful: b.careful || "", suggestion: b.suggestion || "" }))
      : d.bands,
  };
};

const toDraft = (c: CalculatorAdmin): Draft => ({
  ...EMPTY,
  ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, (c as Record<string, unknown>)[k] ?? (EMPTY as Record<string, unknown>)[k]])),
  seo: { ...EMPTY.seo, ...c.seo },
  hero: { ...EMPTY.hero, ...c.hero },
  compute: { ...EMPTY.compute, ...c.compute },
  listing: { ...EMPTY.listing, ...c.listing },
  customFields: (c.customFields || []).map((f) => ({ name: f.name, label: f.label, type: f.type || "text", placeholder: f.placeholder || "", options: f.options || [] })),
  faqs: (c.faqs || []).map((f) => ({ question: f.question, answer: f.answer })),
  formMode: c.formMode === "matching" || c.formMode === "kundli" ? c.formMode : "standard",
  matchForm: normMatch(c.matchForm, c.slug),
  forms: (c.forms || []).map((f) => ({ id: f.id, title: f.title || "", subtitle: f.subtitle || "", fields: f.fields || [], questions: (f.questions || []).map((q) => ({ name: q.name, label: q.label, type: q.type || "text", placeholder: q.placeholder || "", options: q.options || [] })) })),
});

const TABS = ["Page", "Article", "FAQs", "SEO", "Form & AI", "Listing"] as const;
const CHART_ENDPOINTS = ["planet-detail", "mahadasha", "antardasha", "paryantardasha", "mangaldosh", "manglikdosh", "extended-kundli-details", "list-of-yogas", "friendship-detail", "kp-planet", "kp-house", "shad-bala"];
const SLUG_RE = /^[a-z0-9-]+$/i;

export default function AdminEdit() {
  // Two kinds of page share this editor: the single Kundli matching form (/admin/kundli-matching) and the calculators
  const { pathname } = useLocation();
  const kundli = pathname.startsWith("/admin/kundli-matching");
  const kgen = pathname === "/admin/kundli";
  const fixed = kundli || kgen;
  const params = useParams();
  const kslug = params.page ?? KUNDLI_SLUG; // which of the six Kundli matching pages
  const kpage = kundliPage(kslug);
  const calculatorId = kgen ? KUNDLI_GEN_SLUG : kundli ? kslug : params.calculatorId;
  const [search] = useSearchParams();
  const lang = (search.get("lang") === "hi" ? "hi" : "en") as Lang;
  const navigate = useNavigate();
  const toast = useToast();

  const { data, isLoading, error, refetch } = useAdminGetQuery({ calculatorId: calculatorId || "", lang }, { skip: !calculatorId, refetchOnMountOrArgChange: true });
  // The Kundli matching form is created on first save: until then it simply does not exist yet
  const [created, setCreated] = useState(false);
  const missing = fixed && !created && (error as { status?: number } | undefined)?.status === 404;
  const isNew = fixed ? missing && lang === "en" : !calculatorId;
  const [create, createState] = useAdminCreateMutation();
  const [update, updateState] = useAdminUpdateMutation();
  const [remove, removeState] = useAdminDeleteMutation();

  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [original, setOriginal] = useState<string>(JSON.stringify(EMPTY));
  const [originalForms, setOriginalForms] = useState<string>(JSON.stringify(EMPTY.forms));
  const [originalMatch, setOriginalMatch] = useState<string>(JSON.stringify([EMPTY.formMode, EMPTY.matchForm]));
  const [tab, setTab] = useState<(typeof TABS)[number]>("Page");
  const previewMarkdown = useDeferredValue(draft.contentMarkdown); // keeps typing smooth on long articles
  const [confirmDelete, setConfirmDelete] = useState("");

  useEffect(() => {
    if (kundli && missing && lang === "en") {
      const d: Draft = { ...EMPTY, slug: kslug, formMode: "matching", hero: { h1: kpage?.h1 ?? "Kundli Matching", subtitle: kpage?.subtitle ?? "" }, matchForm: defaultMatchForm("en", kslug) };
      setDraft(d);
      setOriginal(JSON.stringify(d));
    }
    if (kgen && missing && lang === "en") {
      const d: Draft = { ...EMPTY, slug: KUNDLI_GEN_SLUG, formMode: "kundli", hero: { h1: "Free Kundli", subtitle: "" }, forms: defaultKundliForms("en") };
      setDraft(d);
      setOriginal(JSON.stringify(d));
    }
  }, [kundli, kgen, missing, lang, kslug, kpage]);

  useEffect(() => {
    if (data) {
      const d = toDraft(data);
      if (kundli) d.formMode = "matching";
      else if (kgen) {
        d.formMode = "kundli";
        if (!d.forms.length) d.forms = defaultKundliForms(lang);
      } else d.formMode = "standard";
      setDraft(d);
      setOriginal(JSON.stringify(d));
      setOriginalForms(JSON.stringify(d.forms));
      setOriginalMatch(JSON.stringify([d.formMode, d.matchForm]));
    }
  }, [data, kundli, kgen, lang]);

  const dirty = JSON.stringify(draft) !== original;
  const saving = createState.isLoading || updateState.isLoading;
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saving && currentLocation.pathname !== nextLocation.pathname);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const problems = useMemo(() => {
    const p: string[] = [];
    if (!isNew && !SLUG_RE.test(draft.calculatorId)) p.push("Id: letters, numbers and dashes only");
    if (!SLUG_RE.test(draft.slug)) p.push("Slug: letters, numbers and dashes only");
    if (isNew && !draft.hero.h1.trim()) p.push("Page heading (H1) is required");
    if (!isNew && !draft.name.trim()) p.push("Name is required");
    if (draft.formMode === "matching") {
      const m = draft.matchForm;
      if (!m.title.trim()) p.push("Matching form: add a heading");
      // The matching provider needs date, time and place of birth for both people
      matchRequired(draft.slug).forEach((k) => !m.fields.includes(k) && p.push(`Matching form: add the ${fieldLabel(k)} (the match needs it)`));
      if (!m.bands.length) p.push("Add at least one score range message");
      m.bands.forEach((b, i) => {
        if (i === 0 && b.from !== 0) p.push("Score ranges: the first range must start at 0");
        if (i > 0 && !(b.from > m.bands[i - 1].from)) p.push(`Score range ${i + 1}: it must start higher than range ${i}`);
        if (b.from >= MATCH_MAX_SCORE) p.push(`Score range ${i + 1}: it must start below ${MATCH_MAX_SCORE}`);
        if (!b.headline.trim() && !b.description.trim()) p.push(`Score range ${i + 1}: write a headline or a description`);
      });
    } else if (draft.formMode === "kundli") {
      const f = draft.forms[0];
      if (draft.forms.length !== 1 || !f) p.push("The Kundli page has exactly one form");
      else {
        if (!f.title.trim()) p.push("Kundli form: add a heading");
        KUNDLI_REQUIRED.forEach((k) => !f.fields.includes(k) && p.push(`Kundli form: add the ${fieldLabel(k)} (the chart needs it)`));
        if (f.questions.length) p.push("Kundli form: extra questions are not used, remove them");
      }
    } else if (draft.forms.length) {
      const people = draft.forms.filter(isPersonForm);
      const kind = formOf(draft.compute.calculatorType);
      const need = FORM_NEEDS[kind];
      const dobRequired = need.dob !== false; // name-based calculators (name compatibility) can leave the date out
      const keys = new Set<string>();
      draft.forms.forEach((f, i) => {
        const n = `Form ${i + 1}`;
        if (!f.title.trim()) p.push(`${n}: add a heading`);
        if (!f.fields.length && !f.questions.length) p.push(`${n} is empty: add a birth detail or a question`);
        if (dobRequired && isPersonForm(f) && !f.fields.includes("dob")) p.push(`${n}: add the Date of birth`);
        f.questions.forEach((q, j) => {
          if (!q.label.trim() || !q.name.trim()) p.push(`${n}, question ${j + 1}: the question and its key are required`);
          if (q.type === "select" && !q.options?.length) p.push(`${n}, question ${j + 1}: add options for a dropdown`);
          if (keys.has(q.name)) p.push(`${n}: the key "${q.name}" is used by another question`);
          keys.add(q.name);
        });
      });
      if (!people.length) p.push(dobRequired ? "Add the Date of birth to one of the forms" : "Add the Full name to one of the forms");
      if (people.length > 2) p.push("Only two forms can ask for birth details (the visitor and a partner)");
      // What the calculation itself needs from the visitor
      people.forEach((f, i) => {
        const who = people.length > 1 ? `Form with birth details #${i + 1}` : "The birth details form";
        if (need.time && !f.fields.includes("tob")) p.push(`${who}: this calculator needs the Time of birth`);
        if (need.place && !f.fields.includes("pob")) p.push(`${who}: this calculator needs the Place of birth`);
      });
      if (need.partner && people.length < 2) p.push("This calculator compares two people: add a second form with birth details");
      if (kind === "numerology" || kind === "nameCouple") people.forEach((f) => !f.fields.includes("name") && p.push("This calculator needs the Full name"));
    }
    return p;
  }, [draft, isNew]);

  const save = async () => {
    if (problems.length) return void toast.error(problems[0]);
    const { lang: _draftLang, forms, formMode, matchForm, ...rest } = draft;
    // Older calculators keep their standard form until their forms (or the form type) are edited
    const modeChanged = JSON.stringify([formMode, matchForm]) !== originalMatch;
    const formsChanged = JSON.stringify(forms) !== originalForms || (modeChanged && formMode === "standard");
    const formData = { ...(formsChanged ? { forms } : {}), ...(modeChanged ? { formMode, ...(formMode === "matching" || matchForm.fields.length ? { matchForm } : {}) } : {}) };
    // New calculators send only the slug and H1 (the server sets id, name and language)
    const { calculatorId: _id, name: _name, lang: _lang, hero, matchForm: _mf, ...createRest } = draft;
    const res = isNew
      ? await create({ ...createRest, ...(draft.formMode === "matching" ? { matchForm: draft.matchForm, prompt: "" } : {}), ...(kgen ? { prompt: "" } : {}), hero: fixed ? { h1: hero.h1, subtitle: hero.subtitle || "" } : { h1: hero.h1 } } as Partial<CalculatorAdmin>)
      : await update({ calculatorId: calculatorId!, lang, data: { ...rest, ...formData } });
    if ("error" in res && res.error) return void toast.error(errorMessage(res.error, { network: "Can't reach the server.", tooMany: "Too many requests.", generic: "Save failed." }));
    setOriginal(JSON.stringify(draft));
    setOriginalForms(JSON.stringify(draft.forms));
    setOriginalMatch(JSON.stringify([draft.formMode, draft.matchForm]));
    toast.success("Saved. The site shows the change right away.");
    if (fixed) {
      if (isNew) {
        setCreated(true);
        refetch();
      }
      return;
    }
    if (isNew) navigate(`/admin/calculators/${draft.slug}?lang=en`, { replace: true });
    else if (rest.calculatorId !== calculatorId) navigate(`/admin/calculators/${rest.calculatorId}?lang=${lang}`, { replace: true });
  };

  const doDelete = async () => {
    const res = await remove({ calculatorId: calculatorId!, lang });
    if ("error" in res && res.error) return void toast.error("Delete failed.");
    setOriginal(JSON.stringify(draft));
    toast.success("Deleted.");
    navigate("/admin", { replace: true });
  };

  if (kundli && !kpage) return <p className="text-ember">There is no such Kundli matching page.</p>;
  if (!isNew && isLoading) return <div className="skeleton h-96" />;
  if (kgen && lang === "hi" && (error as { status?: number } | undefined)?.status === 404)
    return (
      <p className="text-mist">
        There is no Hindi Kundli page yet. <Link to="/admin/kundli" className="text-gold hover:underline">Back to the English page</Link>
      </p>
    );
  if (kundli && lang === "hi" && (error as { status?: number } | undefined)?.status === 404)
    return (
      <p className="text-mist">
        There is no Hindi Kundli matching form yet. <Link to={`/admin/kundli-matching${kslug === KUNDLI_SLUG ? "" : "/" + kslug}`} className="text-gold hover:underline">Back to the English form</Link>
      </p>
    );
  if (!isNew && error) return <p className="text-ember">{errorMessage(error, { network: "Can't reach the server.", tooMany: "Too many requests.", generic: "Not found." })}</p>;

  const sitePath = `${draft.lang === "hi" ? "/hi" : ""}${draft.formMode === "matching" ? kundliPage(draft.slug)?.path ?? "/kundli-matching" : draft.formMode === "kundli" ? KUNDLI_GEN_PATH : `/calculators/${draft.slug}`}`;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {!fixed && (
            <Link to="/admin" className="inline-flex items-center gap-1.5 text-sm text-mist hover:text-star">
              <ArrowLeft size={15} /> All calculators
            </Link>
          )}
          <h1 className="mt-2 font-display text-3xl font-semibold text-star">{kgen ? "Free Kundli page" : kundli ? kpage?.label ?? "Kundli matching" : isNew ? "New calculator" : draft.hero.h1 || draft.name}</h1>
          {kundli && isNew && <p className="mt-1 text-sm text-haze">This Kundli matching page is not created yet. Set it up below and press Create.</p>}
          {kgen && isNew && <p className="mt-1 text-sm text-haze">The Kundli page (/kundli) is not created yet. Set it up below and press Create.</p>}
          {!isNew && (
            <p className="mt-1 text-sm text-haze">
              {draft.calculatorId} · {lang.toUpperCase()} ·{" "}
              <a href={sitePath} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-gold hover:underline">
                View page <ExternalLink size={12} />
              </a>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <AnimatePresence>{dirty && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm text-gold">Unsaved changes</motion.span>}</AnimatePresence>
          {/* Visible on every tab, right next to Save/Create */}
          <label className="btn-ghost cursor-pointer select-none !px-4 !py-2.5 text-sm font-semibold text-star">
            <input type="checkbox" className="h-4 w-4 cursor-pointer accent-[var(--color-gold)]" checked={draft.isActive} onChange={(e) => set("isActive", e.target.checked)} />
            Live on the site
          </label>
          <button className="btn-primary" onClick={save} disabled={saving || (!dirty && !isNew)}>
            {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />} {saving ? (isNew ? "Creating…" : "Saving…") : isNew ? "Create" : "Save"}
          </button>
        </div>
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-fg/[0.07]" role="tablist">
        {TABS.filter((t) => !(fixed && t === "Listing")).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative whitespace-nowrap px-4 py-2.5 text-sm font-semibold ${tab === t ? "text-star" : "text-haze hover:text-mist"}`}>
            {t}
            {tab === t && <motion.span layoutId="admin-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-gold" />}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel">
        {tab === "Page" && (
          <div className="panel grid gap-5 p-6 md:grid-cols-2">
            {/* Same two fields as "New calculator". The id, internal name, language and intro line keep their saved values. */}
            <Field id="slug" label="URL slug" hint={kgen ? `Fixed: this page is always shown at ${KUNDLI_GEN_PATH}` : kundli ? `Fixed: this page is always shown at ${kpage?.path ?? "/kundli-matching"}` : `/calculators/${draft.slug || "…"}`}>
              {(a) => <input {...a} className="field" value={draft.slug} readOnly={fixed} disabled={fixed} onChange={(e) => set("slug", e.target.value.trim())} />}
            </Field>
            <Field id="h1" label="Page heading (H1)">
              {(a) => <input {...a} className="field" value={draft.hero.h1} onChange={(e) => set("hero", { ...draft.hero, h1: e.target.value })} />}
            </Field>
            {fixed && (
              <>
                <Field id="sub" label="Subtitle (under the heading)" className="md:col-span-2">
                  {(a) => <input {...a} className="field" value={draft.hero.subtitle ?? ""} onChange={(e) => set("hero", { ...draft.hero, subtitle: e.target.value })} />}
                </Field>
                {kundli && (
                  <Field id="short-kundli" label="Card description" className="md:col-span-2" hint="The text shown on the Kundli Matching card. Empty = the page subtitle.">
                    {(a) => <textarea {...a} rows={3} className="field" value={draft.listing.shortDescription} onChange={(e) => set("listing", { ...draft.listing, shortDescription: e.target.value })} />}
                  </Field>
                )}
              </>
            )}
          </div>
        )}

        {tab === "Article" && (
          <div className="panel p-6">
            <p className="mb-3 text-sm text-mist">Markdown. Use ## for sections (they appear in “On this page”). The preview updates as you type.</p>
            <SplitPane
              storageKey="ambara:admin:article-split"
              leftLabel="Editor"
              rightLabel="Preview"
              left={
                <textarea
                  className="field h-[70vh] min-h-[24rem] resize-none font-mono text-sm leading-relaxed"
                  value={draft.contentMarkdown}
                  onChange={(e) => set("contentMarkdown", e.target.value)}
                  aria-label="Article markdown"
                />
              }
              right={
                <div className="h-[70vh] min-h-[24rem] overflow-y-auto rounded-2xl border border-fg/10 p-6" aria-label="Live preview">
                  {previewMarkdown.trim() ? (
                    <Article markdown={previewMarkdown} slugIndex={buildSlugIndex({})} />
                  ) : (
                    <p className="text-sm text-haze">The preview appears here as you type.</p>
                  )}
                </div>
              }
            />
            <p className="mt-2 text-xs text-haze">{draft.contentMarkdown.length.toLocaleString()} characters</p>
          </div>
        )}

        {tab === "FAQs" && (
          <ListEditor<Faq>
            items={draft.faqs}
            onChange={(v) => set("faqs", v)}
            empty={{ question: "", answer: "" }}
            addLabel="Add question"
            render={(f, upd, i) => (
              <div className="grid gap-3">
                <Field id={`faq-q-${i}`} label="Question">
                  {(a) => <input {...a} className="field" value={f.question} onChange={(e) => upd({ ...f, question: e.target.value })} />}
                </Field>
                <Field id={`faq-a-${i}`} label="Answer">
                  {(a) => <textarea {...a} rows={3} className="field" value={f.answer} onChange={(e) => upd({ ...f, answer: e.target.value })} />}
                </Field>
              </div>
            )}
          />
        )}

        {tab === "SEO" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel grid gap-5 p-6">
              <Field id="mt" label={`Meta title (${draft.seo.metaTitle.length}/60)`} error={draft.seo.metaTitle.length > 70 ? "Long titles get cut off in Google" : undefined}>
                {(a) => <input {...a} className="field" value={draft.seo.metaTitle} onChange={(e) => set("seo", { ...draft.seo, metaTitle: e.target.value })} />}
              </Field>
              <Field id="md" label={`Meta description (${draft.seo.metaDescription.length}/160)`} error={draft.seo.metaDescription.length > 180 ? "Long descriptions get cut off in Google" : undefined}>
                {(a) => <textarea {...a} rows={4} className="field" value={draft.seo.metaDescription} onChange={(e) => set("seo", { ...draft.seo, metaDescription: e.target.value })} />}
              </Field>
            </div>
            <div className="rounded-[var(--radius-card)] bg-white p-6 text-left">
              <p className="text-xs text-[#4d5156]">ambara.io › calculators › {draft.slug}</p>
              <p className="mt-1 truncate text-xl text-[#1a0dab]">{draft.seo.metaTitle || draft.hero.h1 || "Page title"}</p>
              <p className="mt-1 line-clamp-2 text-sm text-[#4d5156]">{draft.seo.metaDescription || draft.hero.subtitle || "Description"}</p>
            </div>
          </div>
        )}

        {tab === "Form & AI" && (
          <div className="grid gap-6">
            {kundli ? (
              <MatchBuilder match={draft.matchForm} onChange={(m) => set("matchForm", m)} required={matchRequired(draft.slug)} />
            ) : kgen ? (
              <>
                <p className="text-sm text-mist">One form: the chart needs the date, time and place of birth. Name and gender are optional. The result shows the chart data (no AI reading).</p>
                <FormsBuilder forms={draft.forms} onChange={(forms) => set("forms", forms)} lang={lang} legacyQuestions={0} onConvertDefault={() => set("forms", defaultKundliForms(lang))} />
              </>
            ) : (
              <FormsBuilder
                forms={draft.forms}
                onChange={(forms) => set("forms", forms)}
                lang={lang}
                legacyQuestions={draft.customFields.length}
                fieldHint={FORM_NEEDS[formOf(draft.compute.calculatorType)].dob === false ? "Click + to add a field to this form. This calculator works from the two names alone: the date of birth is optional. Add it to also compare the birth numbers." : undefined}
                onConvertDefault={() => set("forms", legacyToForms(draft.compute.calculatorType, draft.customFields, lang))}
              />
            )}
            {/* Kundli matching has no AI instructions: its words come from the score ranges */}
            {!fixed && (
            <div className="panel p-6">
              <Field id="prompt" label="AI instructions (system prompt)" hint="Leave empty to use the default prompt. Hindi pages fall back to the English prompt when empty.">
                {(a) => <textarea {...a} className="field min-h-[40vh] font-mono text-sm" value={draft.prompt} onChange={(e) => set("prompt", e.target.value)} />}
              </Field>
            </div>
            )}
          </div>
        )}

        {tab === "Listing" && (
          <div className="panel grid gap-5 p-6 md:grid-cols-2">
            <Field id="ctype" label="How the result is computed">
              {(a) => (
                <select {...a} className="field" value={draft.compute.calculatorType} onChange={(e) => set("compute", { ...draft.compute, calculatorType: e.target.value as Draft["compute"]["calculatorType"] })}>
                  <option value="generic">Generic (planet details → AI)</option>
                  <option value="charaKarakas">Chara Karakas (Atmakaraka / Darakaraka)</option>
                  {[...WESTERN_TYPES].map((type) => (
                    <option key={type} value={type}>
                      {/* "lifePath" → "Life path" */}
                      {type.replace(/([A-Z])/g, " $1").toLowerCase().replace(/^./, (x) => x.toUpperCase())}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field id="chart" label="Chart data used" hint={WESTERN_TYPES.has(draft.compute.calculatorType) ? "Not used: this type is calculated by the site itself." : undefined}>
              {(a) => (
                <select {...a} disabled={WESTERN_TYPES.has(draft.compute.calculatorType)} className="field disabled:opacity-50" value={draft.compute.chartEndpoint} onChange={(e) => set("compute", { ...draft.compute, chartEndpoint: e.target.value })}>
                  {CHART_ENDPOINTS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              )}
            </Field>
            <div className="md:col-span-2 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-star text-sm">Most Popular Category ⭐</p>
                <p className="text-xs text-mist mt-0.5">Show this calculator on the public site in the Most Popular section.</p>
              </div>
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs text-amber-300">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-amber-400"
                  checked={draft.listing.group === "popular"}
                  onChange={(e) => set("listing", { ...draft.listing, group: e.target.checked ? "popular" : "" })}
                />
                <span>Include in Most Popular</span>
              </label>
            </div>
            <Field id="hubcat" label="Hub category" hint="Where the card appears on the Calculators page, and its colour. Empty = automatic.">
              {(a) => (
                <select {...a} className="field" value={draft.listing.hubCategory || ""} onChange={(e) => set("listing", { ...draft.listing, hubCategory: e.target.value })}>
                  <option value="">Automatic</option>
                  {DOC_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{c.title.en}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field id="cat" label="Category (advanced)" hint="Usually empty. “sarkari-naukri-yog” marks an exam calculator. To choose the section on the site, use Hub category.">
              {(a) => <input {...a} className="field" value={draft.category || ""} onChange={(e) => set("category", e.target.value.trim())} />}
            </Field>
            <Field id="sort" label="Sort order" hint="1 shows first in its section, then 2, 3… 0 = normal place.">
              {(a) => <input {...a} type="number" min={0} step={1} className="field" value={draft.listing.sortOrder} onChange={(e) => set("listing", { ...draft.listing, sortOrder: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />}
            </Field>
            <Field id="short" label="Card description" className="md:col-span-2" hint="The text on the card. Empty = the page subtitle.">
              {(a) => <textarea {...a} rows={3} className="field" value={draft.listing.shortDescription} onChange={(e) => set("listing", { ...draft.listing, shortDescription: e.target.value })} />}
            </Field>
          </div>
        )}
      </div>

      {!isNew && !fixed && (
        <div className="mt-12 rounded-[var(--radius-card)] border border-ember/25 p-6">
          <h2 className="font-semibold text-ember">Delete this language version</h2>
          <p className="mt-1 text-sm text-mist">
            Removes the {lang.toUpperCase()} page of <b className="text-star">{calculatorId}</b> permanently. Type the id to confirm.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <input className="field max-w-xs" placeholder={calculatorId} value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} />
            <button className="btn-ghost !border-ember/40 text-ember disabled:opacity-40" disabled={confirmDelete !== calculatorId || removeState.isLoading} onClick={doDelete}>
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* Full-screen loader while a new calculator is being created: blocks double submits and edits */}
      <AnimatePresence>
        {isNew && createState.isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] grid place-items-center bg-ink/70 px-4 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div className="panel flex max-w-xs flex-col items-center gap-4 !bg-night p-8 text-center">
              <Loader2 size={36} className="animate-spin text-gold" />
              <div>
                <p className="font-display text-lg font-semibold text-star">Creating calculator…</p>
                <p className="mt-1 text-sm text-mist">Please wait, you will be taken to the editor when it is ready.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {blocker.state === "blocked" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] grid place-items-center bg-ink/70 px-4 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} className="panel max-w-sm !bg-night p-6" role="alertdialog" aria-modal>
              <h2 className="font-display text-xl font-semibold text-star">Leave without saving?</h2>
              <p className="mt-2 text-sm text-mist">Your changes to this calculator will be lost.</p>
              <div className="mt-6 flex justify-end gap-3">
                <button className="btn-ghost" onClick={() => blocker.reset()}>
                  Stay
                </button>
                <button className="btn-primary" onClick={() => blocker.proceed()}>
                  Leave
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
