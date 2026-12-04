// Kundli matching result: the score out of 36, the eight kootas, and the admin's message for the score's range.
// Everything here comes from the provider's score and the calculator's own score ranges: no AI text.
import { Link } from "react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Clock, Compass, Lightbulb, ThumbsUp } from "lucide-react";
import type { Lang, MatchResult } from "~/lib/types";
import { withLang } from "~/lib/lang";
import { LumiMark } from "~/components/lumi/LumiMark";
import { ScoreRing } from "./ScoreRing";
import { ResultButtons } from "./ResultActions";

const TEXT = {
  en: {
    eyebrow: "Kundli matching score",
    of: "of 36 gunas",
    matched: "Fully matched kootas",
    review: "Kootas to review",
    none: "None",
    approx: (names: string) => `Birth time not given for ${names}, so the chart was cast for 12:00 noon. Treat this score as approximate.`,
    table: "Detailed Guna Milan Analysis",
    tableSub: "8 Kootas compared across both horoscopes",
    criteria: "Criteria",
    p1: "Person 1",
    p2: "Person 2",
    points: "Points",
    desc: "Description",
    full: "Full Score",
    total: "Total",
    working: "What's working",
    careful: "Where to be careful",
    suggestion: "Our suggestion",
    lumi: "Send to Lumi",
    lumiHint: "Ask Lumi, our AI astrologer, what this score means for you",
    weakLine: (names: string) => `${names} ${names.includes(",") ? "are" : "is"} weak. Ask whether ${names.includes(",") ? "they matter" : "it matters"} in your case.`,
    band: (from: number, to: number) => `${from}–${to} gun`,
  },
  hi: {
    eyebrow: "कुंडली मिलान स्कोर",
    of: "36 गुणों में से",
    matched: "पूर्ण मेल वाले कूट",
    review: "ध्यान देने योग्य कूट",
    none: "कोई नहीं",
    approx: (names: string) => `${names} का जन्म समय नहीं दिया गया, इसलिए कुंडली दोपहर 12:00 के लिए बनी है। इस स्कोर को अनुमानित मानें।`,
    table: "विस्तृत गुण मिलान विश्लेषण",
    tableSub: "दोनों कुंडलियों में 8 कूटों की तुलना",
    criteria: "कूट",
    p1: "व्यक्ति 1",
    p2: "व्यक्ति 2",
    points: "अंक",
    desc: "विवरण",
    full: "पूर्णांक",
    total: "कुल",
    working: "क्या अच्छा है",
    careful: "कहाँ सावधानी रखें",
    suggestion: "हमारा सुझाव",
    lumi: "लूमी को भेजें",
    lumiHint: "हमारी AI ज्योतिषी लूमी से पूछें कि इस स्कोर का आपके लिए क्या अर्थ है",
    weakLine: (names: string) => `${names} कमज़ोर ${names.includes(",") ? "हैं" : "है"}। देखें कि आपके मामले में यह मायने रखता है या नहीं।`,
    band: (from: number, to: number) => `${from}–${to} गुण`,
  },
} as const;

const num = (n: number) => (Number.isInteger(n) ? String(n) : String(n));

function Prose({ text }: { text: string }) {
  return (
    <div className="text-[0.95rem] leading-relaxed text-mist [&_a]:font-semibold [&_a]:text-aurora [&_a]:underline [&_em]:text-star [&_p+p]:mt-3.5 [&_strong]:text-star [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}

function Pill({ k, tone }: { k: { name: string; points: number; max: number }; tone: "good" | "bad" }) {
  const cls = tone === "good" ? "border-lagoon/30 bg-lagoon/10 text-lagoon" : "border-ember/30 bg-ember/10 text-ember";
  return (
    <span className={`inline-flex items-baseline gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${cls}`}>
      {k.name}
      <span className="text-xs font-medium opacity-70">
        {num(k.points)}/{k.max}
      </span>
    </span>
  );
}

export function MatchResultView({ match, lang, editTo, title }: { match: MatchResult; lang: Lang; editTo: string; title: string }) {
  const t = TEXT[lang === "hi" ? "hi" : "en"];
  const { score, band, kootas, people } = match;
  const [a, b] = people;
  const full = kootas.filter((k) => k.points >= k.max);
  const weak = kootas.filter((k) => k.points / k.max < 0.5);
  const approx = people.filter((p) => p.approxTime).map((p, i) => p.name || (i === 0 ? t.p1 : t.p2));
  const names = [a?.name, b?.name].filter(Boolean).join(" & ");
  // Score colour band, same idea as the score ring: ember below 40%, gold up to 70%, lagoon above
  const pct = score / match.max;
  const tone = pct < 0.4 ? "text-ember" : pct < 0.7 ? "text-gold" : "text-lagoon";

  // What Lumi is asked: the real numbers, so the answer is about this match
  const ask =
    lang === "hi"
      ? `मेरा कुंडली मिलान स्कोर ${num(score)}/36 है${names ? ` (${names})` : ""}।${weak.length ? ` कमज़ोर कूट: ${weak.map((k) => `${k.name} ${num(k.points)}/${k.max}`).join(", ")}।` : ""} इसका क्या अर्थ है और मुझे क्या ध्यान रखना चाहिए?`
      : `My Kundli matching score is ${num(score)}/36${names ? ` (${names})` : ""}.${weak.length ? ` Weak kootas: ${weak.map((k) => `${k.name} ${num(k.points)}/${k.max}`).join(", ")}.` : ""} What does this mean and what should I pay attention to?`;
  const lumiTo = withLang(lang, `/lumi?q=${encodeURIComponent(ask)}`);

  return (
    <div className="flex flex-col gap-6">
      {/* Score and summary */}
      <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="panel p-6 sm:p-8" aria-label={t.eyebrow}>
        <p className="eyebrow">{t.eyebrow}</p>
        {names && <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-star sm:text-4xl">{names.split(" & ").join(" & ")}</h2>}
        <div className="mt-8 grid items-center gap-8 md:grid-cols-[260px_1fr]">
          <div className="flex flex-col items-center rounded-3xl border border-gold/20 bg-gold/[0.06] p-6">
            <ScoreRing score={score} max={match.max} size={190} half />
            <p className="mt-3 text-sm text-mist">{t.of}</p>
            {band?.headline && <span className={`mt-3 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold ${tone}`}>{band.headline.replace(/\s*\(.*\)\s*$/, "")}</span>}
          </div>

          <div className="min-w-0">
            {band?.headline && (
              <p className="flex items-start gap-2.5 font-display text-xl font-semibold text-star">
                <CheckCircle2 size={22} className={`mt-0.5 shrink-0 ${tone}`} /> {band.headline}
              </p>
            )}
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-haze">{t.matched}</p>
            <div className="mt-2 flex flex-wrap gap-2">{full.length ? full.map((k) => <Pill key={k.key} k={k} tone="good" />) : <span className="text-sm text-mist">{t.none}</span>}</div>
            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-haze">{t.review}</p>
            <div className="mt-2 flex flex-wrap gap-2">{weak.length ? weak.map((k) => <Pill key={k.key} k={k} tone="bad" />) : <span className="text-sm text-mist">{t.none}</span>}</div>

            {approx.length > 0 && (
              <p className="mt-5 flex gap-2.5 rounded-2xl border border-gold/25 bg-gold/[0.08] p-4 text-sm leading-relaxed text-mist">
                <Clock size={16} className="mt-0.5 shrink-0 text-gold" /> {t.approx(approx.join(lang === "hi" ? " और " : " and "))}
              </p>
            )}

            <div className="mt-6 max-w-md">
              <ResultButtons editTo={editTo} title={title} />
            </div>
            <Link to={lumiTo} className="group mt-5 inline-flex items-center gap-3 rounded-full border border-aurora/30 bg-aurora/[0.08] py-2 pl-2 pr-5 transition-colors hover:bg-aurora/[0.16]" title={t.lumiHint}>
              <LumiMark size={30} />
              <span className="text-sm font-semibold text-star">{t.lumi}</span>
              <span aria-hidden className="text-aurora transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Short message for the range */}
      {band && (band.headline || band.subline) && (
        <section className="rounded-3xl border border-gold/40 bg-gold/[0.08] p-5 sm:p-6">
          <p className="font-display text-lg font-semibold text-star">
            {band.headline} <span className="text-sm font-medium text-haze">· {t.band(band.from, band.to)}</span>
          </p>
          {(band.subline || weak.length > 0) && <p className="mt-1.5 text-sm leading-relaxed text-mist">{band.subline || t.weakLine(weak.map((k) => k.name).join(", "))}</p>}
          <Link to={lumiTo} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-aurora hover:underline">
            {t.lumi} →
          </Link>
        </section>
      )}

      {/* Koota table */}
      <section className="panel overflow-hidden" aria-label={t.table}>
        <div className="p-6 pb-4 sm:p-7 sm:pb-4">
          <h3 className="font-display text-2xl font-semibold text-star">{t.table}</h3>
          <p className="mt-1 text-sm text-haze">{t.tableSub}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="bg-fg/[0.04] text-xs font-semibold text-haze">
                <th className="px-6 py-3">{t.criteria}</th>
                <th className="px-3 py-3">{a?.name || t.p1}</th>
                <th className="px-3 py-3">{b?.name || t.p2}</th>
                <th className="px-3 py-3">{t.points}</th>
                <th className="px-3 py-3">{t.desc}</th>
                <th className="px-6 py-3 text-right">{t.full}</th>
              </tr>
            </thead>
            <tbody>
              {kootas.map((k) => {
                const bad = k.points / k.max < 0.5;
                return (
                  <tr key={k.key} className="border-t border-fg/[0.07]">
                    <td className="px-6 py-3.5 font-semibold text-star">{k.name}</td>
                    <td className="px-3 py-3.5 capitalize text-mist">{k.boy}</td>
                    <td className="px-3 py-3.5 capitalize text-mist">{k.girl}</td>
                    <td className={`px-3 py-3.5 font-bold tabular-nums ${bad ? "text-ember" : "text-lagoon"}`}>{num(k.points)}</td>
                    <td className="px-3 py-3.5 text-mist">{k.description}</td>
                    <td className="px-6 py-3.5 text-right tabular-nums text-haze">{k.max}</td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-fg/10 bg-fg/[0.03]">
                <td className="px-6 py-3.5 font-bold text-star" colSpan={3}>
                  {t.total}
                </td>
                <td className={`px-3 py-3.5 font-bold tabular-nums ${tone}`}>{num(score)}</td>
                <td />
                <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-haze">{match.max}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* The admin's long message for this range */}
      {band && (band.description || band.working || band.careful || band.suggestion) && (
        <section className="panel p-6 sm:p-8">
          {band.headline && <h3 className="font-display text-2xl font-semibold text-star sm:text-[1.7rem]">{band.headline}</h3>}
          {band.description && (
            <div className="mt-4">
              <Prose text={band.description} />
            </div>
          )}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {band.working && <Point icon={ThumbsUp} label={t.working} text={band.working} hue={172} />}
            {band.careful && <Point icon={AlertTriangle} label={t.careful} text={band.careful} hue={14} />}
          </div>
          {band.suggestion && (
            <div className="mt-4">
              <Point icon={Lightbulb} label={t.suggestion} text={band.suggestion} hue={40} />
            </div>
          )}
          <Link to={lumiTo} className="btn-primary mt-6 inline-flex">
            <Compass size={16} /> {t.lumi}
          </Link>
        </section>
      )}

    </div>
  );
}

function Point({ icon: Icon, label, text, hue }: { icon: typeof ThumbsUp; label: string; text: string; hue: number }) {
  return (
    <div className="rounded-2xl border p-5" style={{ borderColor: `hsl(${hue} 70% 55% / 0.28)`, background: `hsl(${hue} 80% 60% / 0.07)` }}>
      <p className="flex items-center gap-2 text-sm font-bold text-star">
        <Icon size={16} style={{ color: `hsl(${hue} 85% 52%)` }} /> {label}
      </p>
      <div className="mt-2">
        <Prose text={text} />
      </div>
    </div>
  );
}
