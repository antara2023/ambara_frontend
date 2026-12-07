import { Field } from "~/components/form/Field";
import { emptyBirth } from "~/components/form/BirthFields";
import { MatchingFields } from "~/components/form/MatchingFields";
import { Plus, Trash2 } from "lucide-react";
import { MATCH_MAX_SCORE } from "~/lib/forms";
import type { BirthFieldKey } from "~/lib/types";
import { useT } from "~/lib/i18n";
import type { FormDef, MatchBand, MatchForm } from "~/lib/types";
import { FieldPicker } from "./FormsBuilder";
import { SplitPane } from "./SplitPane";
import { Prose } from "~/components/result/MatchResult";

const NOOP = () => {};

/** Builds the Kundli-matching form: one heading, a title for each of the two people, the birth fields both people are asked
 *  (picked with +), and the button text. The preview on the right shows it side by side. */
export function MatchBuilder({ match, onChange, required }: { match: MatchForm; onChange: (m: MatchForm) => void; required: BirthFieldKey[] }) {
  const t = useT();
  const set = <K extends keyof MatchForm>(k: K, v: MatchForm[K]) => onChange({ ...match, [k]: v });
  // FieldPicker works on a form; the matching form has the same fields
  const asForm: FormDef = { id: "match", title: match.title, subtitle: match.subtitle, fields: match.fields, questions: [] };
  const empty = match.fields.length === 0;

  return (
    <div className="grid gap-6">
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

          <FieldPicker
            form={asForm}
            required={required}
            hide={["gender"]}
            hint="Both people are asked these same details. The ones marked Required are needed to calculate the match."
            onChange={(f) => set("fields", f.fields)}
          />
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
                <p className="rounded-xl border border-dashed border-fg/15 p-4 text-center text-xs text-haze">Add a birth detail and both people appear here side by side.</p>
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
    <ScoreMessages match={match} onChange={onChange} />
    </div>
  );
}

const area = "field min-h-[5.5rem] leading-relaxed";
const STEP = 0.5;

/** The messages shown for each range of the Ashtakoot score (0-36). A range runs from its "From" up to the next range's "From"
 *  (the last one to 36), so every possible score gets exactly one message. */
function ScoreMessages({ match, onChange }: { match: MatchForm; onChange: (m: MatchForm) => void }) {
  const bands = match.bands;
  const setBands = (b: MatchBand[]) => onChange({ ...match, bands: b });
  const upd = (i: number, patch: Partial<MatchBand>) => setBands(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const end = (i: number) => (i < bands.length - 1 ? bands[i + 1].from : MATCH_MAX_SCORE);
  /** Lowest start allowed for range i: just after the previous range's start, so ranges never overlap or reorder. */
  const lowFrom = (i: number) => (i === 0 ? 0 : bands[i - 1].from + STEP);
  /** Moves the start of range i (which is also the end of range i-1), kept between its neighbours in steps of 0.5. */
  const setFrom = (i: number, raw: number, clamp = false) => {
    if (i <= 0 || i >= bands.length || Number.isNaN(raw)) return;
    const v = clamp ? Math.min(end(i) - STEP, Math.max(lowFrom(i), Math.round(raw / STEP) * STEP)) : raw;
    upd(i, { from: v });
  };
  const addBand = () => {
    const last = bands[bands.length - 1]?.from ?? 0;
    // Half way between the last range's start and 36, in steps of 0.5
    const from = Math.min(MATCH_MAX_SCORE - 0.5, Math.max(last + 0.5, Math.round(((last + MATCH_MAX_SCORE) / 2) * 2) / 2));
    setBands([...bands, { from, headline: "", subline: "", description: "", working: "", careful: "", suggestion: "" }]);
  };

  return (
    <div className="panel p-5 sm:p-6">
      <h3 className="font-display text-lg font-semibold text-star">Result messages by score</h3>
      <p className="mt-1 max-w-3xl text-sm text-mist">
        The match gives a score out of {MATCH_MAX_SCORE}. Write the message visitors see for each range. A range runs from its <b className="text-star">From</b> up to where the next range starts (the last one goes up to
        and includes {MATCH_MAX_SCORE}), so every score gets a message.
      </p>

      <div className="mt-5">
        <Field id="mf-intro" label="Intro line" hint="Shown above the result, whatever the score.">
          {(a) => <textarea {...a} rows={4} className={area} value={match.intro} onChange={(e) => onChange({ ...match, intro: e.target.value })} />}
        </Field>
      </div>

      <div className="mt-6 grid gap-5">
        {bands.map((b, i) => (
          <section key={i} aria-label={`Score range ${i + 1}`} className="rounded-2xl border border-fg/10 bg-fg/[0.03] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-base font-semibold text-star">Range {i + 1}</h4>
              <button type="button" className="btn-ghost !border-ember/40 !px-3 !py-1.5 text-xs text-ember disabled:opacity-40" disabled={bands.length === 1} onClick={() => setBands(bands.filter((_, j) => j !== i).map((x, j) => (j === 0 ? { ...x, from: 0 } : x)))} aria-label={`Delete range ${i + 1}`}>
                <Trash2 size={13} /> Delete range
              </button>
            </div>
            <div className="mb-4 flex flex-wrap items-start gap-4">
              <Field id={`band-${i}-from`} label="From score" hint={i === 0 ? "Always 0" : `Min ${lowFrom(i)}`}>
                {(a) => (
                  <input
                    {...a}
                    type="number"
                    min={lowFrom(i)}
                    max={end(i) - STEP}
                    step={STEP}
                    disabled={i === 0}
                    className="field w-28"
                    value={b.from}
                    onChange={(e) => setFrom(i, Number(e.target.value))}
                    onBlur={(e) => setFrom(i, Number(e.target.value), true)}
                  />
                )}
              </Field>
              <Field id={`band-${i}-to`} label={i === bands.length - 1 ? "To score (included)" : "To score (not included)"} hint={i === bands.length - 1 ? `Always ${MATCH_MAX_SCORE}` : `Next range starts here`}>
                {(a) => (
                  <input
                    {...a}
                    type="number"
                    min={b.from + STEP}
                    max={i === bands.length - 1 ? MATCH_MAX_SCORE : end(i + 1) - STEP}
                    step={STEP}
                    disabled={i === bands.length - 1}
                    className="field w-28"
                    value={end(i)}
                    onChange={(e) => setFrom(i + 1, Number(e.target.value))}
                    onBlur={(e) => setFrom(i + 1, Number(e.target.value), true)}
                  />
                )}
              </Field>
              <p className="pt-8 text-sm text-mist">
                Scores <b className="text-star">{b.from}</b> – <b className="text-star">{end(i)}</b>
                {i === bands.length - 1 ? "" : <span className="text-haze"> (up to, not including {end(i)})</span>}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Field id={`band-${i}-head`} label="Headline">
                {(a) => <input {...a} className="field" value={b.headline} onChange={(e) => upd(i, { headline: e.target.value })} />}
              </Field>
              <Field id={`band-${i}-sub`} label="Sub-line (shown near the score)">
                {(a) => <input {...a} className="field" value={b.subline} onChange={(e) => upd(i, { subline: e.target.value })} />}
              </Field>
              <Field id={`band-${i}-desc`} label="Full description (Markdown)" className="md:col-span-2" hint="Markdown: # heading (## smaller), blank line between paragraphs,**bold**, *italic*, - bullet lists, [text](link). The preview shows how it looks on the result page.">
                {(a) => (
                  <SplitPane
                    storageKey="ambara:admin:band-desc-split"
                    leftLabel="Markdown"
                    rightLabel="Preview"
                    left={<textarea {...a} className="field h-72 resize-none font-mono text-sm leading-relaxed" value={b.description} onChange={(e) => upd(i, { description: e.target.value })} />}
                    right={
                      <div className="h-72 overflow-y-auto rounded-2xl border border-fg/10 p-5" aria-label="Live preview">
                        {b.description.trim() ? <Prose text={b.description} /> : <p className="text-sm text-haze">The preview appears here as you type.</p>}
                      </div>
                    }
                  />
                )}
              </Field>
              <Field id={`band-${i}-work`} label="What's working / still in their favour">
                {(a) => <textarea {...a} rows={4} className={area} value={b.working} onChange={(e) => upd(i, { working: e.target.value })} />}
              </Field>
              <Field id={`band-${i}-care`} label="Where to be careful">
                {(a) => <textarea {...a} rows={4} className={area} value={b.careful} onChange={(e) => upd(i, { careful: e.target.value })} />}
              </Field>
              <Field id={`band-${i}-sug`} label="Our suggestion" className="md:col-span-2">
                {(a) => <textarea {...a} rows={3} className={area} value={b.suggestion} onChange={(e) => upd(i, { suggestion: e.target.value })} />}
              </Field>
            </div>
          </section>
        ))}
      </div>

      <button type="button" className="btn-ghost mt-5" onClick={addBand}>
        <Plus size={16} /> Add score range
      </button>
    </div>
  );
}
