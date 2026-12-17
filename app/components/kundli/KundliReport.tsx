import { Fragment, useMemo, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, ArrowLeft, CheckCircle2, ChevronRight, XCircle } from "lucide-react";
import { formatDob, formatTob } from "~/lib/birth";
import { useT } from "~/lib/i18n";
import type { KundliResult, KundliSection, Lang } from "~/lib/types";

import { ResultButtons } from "~/components/result/ResultActions";

type T = ReturnType<typeof useT>;
type Obj = Record<string, unknown>;

const TABS = ["kTabBasic", "kTabKundli", "kTabKP", "kTabCharts", "kTabReports"] as const;

export function KundliReport({
  data,
  lang,
  editTo,
  title,
}: {
  data: KundliResult;
  lang: Lang;
  editTo?: string;
  title?: string;
}) {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("kTabBasic");
  const s = data.sections;

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Left Sidebar: Vertical Tabs + Edit / Share / WhatsApp */}
      <aside className="flex shrink-0 flex-col gap-4 lg:sticky lg:top-24 lg:w-60">
        <div
          className="panel flex flex-row gap-1.5 overflow-x-auto p-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col"
          role="tablist"
        >
          {TABS.map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-left text-sm font-bold transition ${
                tab === k
                  ? "border-2 border-fg bg-gold text-on-gold shadow-sm"
                  : "text-mist hover:bg-fg/5 hover:text-star"
              }`}
            >
              {t(k)}
            </button>
          ))}
        </div>

        {editTo && (
          <div className="panel p-4">
            <ResultButtons
              editTo={editTo}
              title={title || "Kundli"}
              className="flex flex-col gap-2.5"
            />
          </div>
        )}
      </aside>

      <div role="tabpanel" className="flex min-w-0 flex-1 flex-col gap-6">
        {tab === "kTabBasic" && (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Panel title={t("kBirthDetails")}>
              <KeyValues
                rows={[
                  [t("kName"), data.birth.name],
                  [t("kGender"), data.birth.gender],
                  [t("kDate"), formatDob(data.birth.dob, lang)],
                  [t("kTime"), formatTob(data.birth.tob, lang)],
                  [t("kPlace"), data.birth.place],
                  [t("kTimezone"), `${data.location.timezone} (GMT${data.location.tz >= 0 ? "+" : ""}${data.location.tz})`],
                ]}
              />
            </Panel>
            <Panel title={t("kAvakhada")}>
              <Section section={s.details} t={t}>
                {(d) => <KeyValues rows={Object.entries((d as Obj) || {}).map(([k, v]) => [humanize(k), show(v)])} />}
              </Section>
            </Panel>
          </div>
        )}

        {tab === "kTabKundli" && (
          <>
            <div className="grid gap-6 sm:grid-cols-2">
              {data.charts.slice(0, 2).map((c) => (
                <ChartCard key={c.div} div={c.div} svg={c.svg} lang={lang} t={t} />
              ))}
            </div>
            <Panel title={t("kPlanets")}>
              <Section section={s.planets} t={t}>
                {(d) => <PlanetsTable data={d as Obj} t={t} />}
              </Section>
            </Panel>
            <Panel title={t("kDashas")}>
              <Dashas maha={s.mahadasha} antar={s.antardasha} pratyantar={s.paryantardasha} lang={lang} t={t} />
            </Panel>
          </>
        )}

        {tab === "kTabKP" && (
          <>
            <Panel title={t("kKpPlanets")}>
              <Section section={s.kpPlanets} t={t}>
                {(d) => <KpTable data={d as Obj} t={t} />}
              </Section>
            </Panel>
            <Panel title={t("kShadBala")}>
              <Section section={s.shadBala} t={t}>
                {(d) => <ShadBalaTable data={d as Record<string, Record<string, number | null>>} t={t} />}
              </Section>
            </Panel>
          </>
        )}

        {tab === "kTabCharts" && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.charts.map((c) => (
              <ChartCard key={c.div} div={c.div} svg={c.svg} lang={lang} t={t} />
            ))}
          </div>
        )}

        {tab === "kTabReports" && (
          <>
            <Panel title={t("kYogas")}>
              <Section section={s.yogas} t={t}>
                {(d) => <Yogas list={((d as Obj)?.yogas_list as Obj[]) || []} t={t} />}
              </Section>
            </Panel>
            <Panel title={t("kMangalDosh")}>
              <Section section={s.mangalDosh} t={t}>
                {(d) => <MangalDosh data={d as Obj} t={t} />}
              </Section>
            </Panel>
            <Panel title={t("kFriendship")}>
              <Section section={s.friendship} t={t}>
                {(d) => <Friendship table={(d as Obj)?.permanent_table as Record<string, Record<string, string[]>> | undefined} t={t} />}
              </Section>
            </Panel>
          </>
        )}
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel min-w-0 p-5 sm:p-7">
      <h2 className="mb-4 font-display text-xl font-semibold text-star sm:text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function Section({ section, t, children }: { section: KundliSection; t: T; children: (data: unknown) => React.ReactNode }) {
  if (!section?.ok) return <Missing text={t("kSectionMissing")} />;
  return <>{children(section.data)}</>;
}

function Missing({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-2 rounded-xl border border-fg/10 px-4 py-3 text-sm text-haze">
      <AlertTriangle size={16} className="shrink-0 text-gold" /> {text}
    </p>
  );
}

function KeyValues({ rows }: { rows: [string, string][] }) {
  const shown = rows.filter(([, v]) => v && v.trim());
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm sm:text-base">
      {shown.map(([k, v]) => (
        <Fragment key={k}>
          <dt className="text-mist">{k}</dt>
          <dd className="font-medium text-star">{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-7 sm:px-7">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-fg/10">
            {head.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-3 py-2.5 font-semibold text-mist first:pl-0">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-fg/[0.06] last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`whitespace-nowrap px-3 py-2.5 first:pl-0 ${j === 0 ? "font-semibold text-star" : "text-mist"}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CHART_NAMES: Record<string, { en: string; hi: string }> = {
  D1: { en: "Lagna (Birth chart)", hi: "लग्न (जन्म कुंडली)" },
  D9: { en: "Navamsa (Marriage)", hi: "नवांश (विवाह)" },
  D10: { en: "Dasamsa (Profession)", hi: "दशमांश (व्यवसाय)" },
  D7: { en: "Saptamsa (Children)", hi: "सप्तमांश (संतान)" },
  chalit: { en: "Chalit", hi: "चलित" },
  moon: { en: "Moon chart", hi: "चंद्र कुंडली" },
  sun: { en: "Sun chart", hi: "सूर्य कुंडली" },
  D12: { en: "Dwadasamsa (Parents)", hi: "द्वादशांश (माता-पिता)" },
  D16: { en: "Shodasamsa (Vehicles, comforts)", hi: "षोडशांश (वाहन, सुख)" },
  D20: { en: "Vimsamsa (Spiritual progress)", hi: "विंशांश (आध्यात्मिक उन्नति)" },
  D40: { en: "Khavedamsa (Auspicious effects)", hi: "खवेदांश (शुभ फल)" },
  D45: { en: "Akshavedamsa (General well-being)", hi: "अक्षवेदांश (सामान्य कल्याण)" },
  D60: { en: "Shashtiamsa (Summary of charts)", hi: "षष्ट्यंश (समग्र)" },
};

function ChartCard({ div, svg, lang, t }: { div: string; svg: string | null; lang: Lang; t: T }) {
  const name = CHART_NAMES[div]?.[lang] ?? div;
  const src = useMemo(() => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null), [svg]);
  return (
    <figure className="panel flex flex-col gap-3 p-4">
      <figcaption className="font-display text-base font-semibold text-star">
        {name} <span className="text-xs font-normal text-haze">{div}</span>
      </figcaption>
      <div className="aspect-square w-full overflow-hidden rounded-2xl bg-[#fff8ee]">
        {src ? <img src={src} alt={name} loading="lazy" className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center text-sm text-[#6c688a]">{t("kChartMissing")}</div>}
      </div>
    </figure>
  );
}

const planetRows = (data: Obj) =>
  Object.entries(data || {})
    .filter(([k, v]) => /^\d+$/.test(k) && v && typeof v === "object")
    .map(([, v]) => v as Obj);

function PlanetsTable({ data, t }: { data: Obj; t: T }) {
  const rows = planetRows(data);
  if (!rows.length) return <Missing text={t("kSectionMissing")} />;
  return (
    <Table
      head={[t("kPlanet"), t("kSign"), t("kDegree"), t("kHouse"), t("kNakshatra"), t("kPada"), t("kNakLord"), t("kRetro")]}
      rows={rows.map((p) => [show(p.full_name ?? p.name), show(p.zodiac), degree(p.local_degree), show(p.house), show(p.nakshatra), show(p.nakshatra_pada), show(p.nakshatra_lord), yesNo(p.retro, t)])}
    />
  );
}

function KpTable({ data, t }: { data: Obj; t: T }) {
  const rows = Object.values(data || {}).filter((v): v is Obj => !!v && typeof v === "object" && "full_name" in (v as Obj));
  if (!rows.length) return <Missing text={t("kSectionMissing")} />;
  return (
    <Table
      head={[t("kPlanet"), t("kSign"), t("kHouse"), t("kRetro"), t("kNakshatra"), t("kPada"), t("kNakLord")]}
      rows={rows.map((p) => [show(p.full_name), show(p.zodiac), show(p.house), yesNo(p.retro, t), show(p.pseudo_nakshatra), show(p.pseudo_nakshatra_pada), show(p.pseudo_nakshatra_lord)])}
    />
  );
}

function ShadBalaTable({ data, t }: { data: Record<string, Record<string, number | null>>; t: T }) {
  const kinds = Object.keys(data || {}).filter((k) => data[k] && typeof data[k] === "object");
  const planets = kinds.length ? Object.keys(data[kinds[0]]) : [];
  if (!planets.length) return <Missing text={t("kSectionMissing")} />;
  return (
    <Table
      head={[t("kBala"), ...planets]}
      rows={kinds.map((k) => [humanize(k), ...planets.map((p) => (typeof data[k]?.[p] === "number" ? (data[k][p] as number).toFixed(2) : "–"))])}
    />
  );
}

type Period = { planet: string; full: string; start: string; end: string };

function Dashas({ maha, antar, pratyantar, lang, t }: { maha: KundliSection; antar: KundliSection; pratyantar: KundliSection; lang: Lang; t: T }) {
  const [m, setM] = useState<number | null>(null);
  const [a, setA] = useState<number | null>(null);

  const mahas = useMemo<Period[]>(() => {
    if (!maha.ok) return [];
    const d = maha.data as { mahadasha?: string[]; mahadasha_order?: string[]; dasha_start_date?: string };
    return (d.mahadasha || []).map((planet, i) => ({ planet, full: planet, start: i === 0 ? d.dasha_start_date || "" : d.mahadasha_order?.[i - 1] || "", end: d.mahadasha_order?.[i] || "" }));
  }, [maha]);

  const antars = useMemo<Period[]>(() => {
    if (m === null || !antar.ok) return [];
    const d = antar.data as { antardashas?: string[][]; antardasha_order?: string[][] };
    const names = d.antardashas?.[m] || [];
    const ends = d.antardasha_order?.[m] || [];
    return names.map((full, i) => ({ planet: full.split("/").pop() || full, full, start: i === 0 ? mahas[m]?.start || "" : ends[i - 1] || "", end: ends[i] || "" }));
  }, [antar, m, mahas]);

  const pratyantars = useMemo<Period[]>(() => {
    if (m === null || a === null || !pratyantar.ok) return [];
    const d = pratyantar.data as { paryantardasha?: string[][][]; paryantardasha_order?: string[][][] };
    let names = d.paryantardasha?.[m]?.[a] || [];
    let ends = d.paryantardasha_order?.[m]?.[a] || [];
    const prefix = `${mahas[m]?.planet.slice(0, 2)}/${antars[a]?.planet.slice(0, 2)}/`.toLowerCase();
    const kept = names.filter((n) => n.toLowerCase().startsWith(prefix));
    if (kept.length) {
      names = kept;
      ends = ends.slice(0, kept.length);
    }
    return names.map((full, i) => ({ planet: full.split("/").pop() || full, full, start: i === 0 ? antars[a]?.start || "" : ends[i - 1] || "", end: ends[i] || "" }));
  }, [pratyantar, m, a, mahas, antars]);

  if (!maha.ok || !mahas.length) return <Missing text={t("kSectionMissing")} />;

  const level = m === null ? "maha" : a === null ? "antar" : "pratyantar";
  const rows = level === "maha" ? mahas : level === "antar" ? antars : pratyantars;
  const pick = (i: number) => (level === "maha" ? (setM(i), setA(null)) : level === "antar" ? setA(i) : undefined);
  const back = () => (level === "pratyantar" ? setA(null) : setM(null));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {level !== "maha" && (
          <button onClick={back} className="btn-ghost !px-3 !py-1.5 text-sm">
            <ArrowLeft size={15} /> {t("kBack")}
          </button>
        )}
        <span className="font-semibold text-star">{level === "maha" ? t("kMahadasha") : level === "antar" ? `${t("kAntardasha")} · ${mahas[m!]?.planet}` : `${t("kPratyantar")} · ${antars[a!]?.full}`}</span>
        {level !== "pratyantar" && <span className="text-haze">{t("kDashaHint")}</span>}
      </div>
      {rows.length ? (
        <Table
          head={[t("kPlanet"), t("kStart"), t("kEnd")]}
          rows={rows.map((r, i) => [
            level === "pratyantar" ? (
              r.full
            ) : (
              <button key="p" onClick={() => pick(i)} className="inline-flex items-center gap-1 font-semibold text-gold hover:underline">
                {level === "maha" ? r.planet : r.full} <ChevronRight size={14} />
              </button>
            ),
            date(r.start, lang),
            date(r.end, lang),
          ])}
        />
      ) : (
        <Missing text={t("kSectionMissing")} />
      )}
    </div>
  );
}

function Yogas({ list, t }: { list: Obj[]; t: T }) {
  if (!list.length) return <p className="text-sm text-mist">{t("kNoYogas")}</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((y, i) => (
        <article key={i} className="rounded-2xl border border-fg/10 p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold text-star">{show(y.yoga)}</h3>
            {y.strength_in_percentage !== undefined && (
              <span className="shrink-0 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold">
                {t("kStrength")} {show(y.strength_in_percentage)}%
              </span>
            )}
          </div>
          {!!y.meaning && <p className="mt-2 text-sm leading-relaxed text-mist">{show(y.meaning)}</p>}
          <p className="mt-3 text-xs text-haze">
            {t("kPlanets")}: {list2(y.planets_involved)} · {t("kHouses")}: {list2(y.houses_involved)}
          </p>
        </article>
      ))}
    </div>
  );
}

function MangalDosh({ data, t }: { data: Obj; t: T }) {
  const present = !!data?.is_dosha_present;
  const factors = (data?.factors as Record<string, string> | undefined) || {};
  return (
    <div className="flex flex-col gap-4">
      <p className={`flex items-center gap-2 font-semibold ${present ? "text-ember" : "text-lagoon"}`}>
        {present ? <XCircle size={20} /> : <CheckCircle2 size={20} />} {present ? t("kDoshPresent") : t("kDoshAbsent")}
      </p>
      {!!data?.bot_response && <p className="text-sm leading-relaxed text-mist">{show(data.bot_response)}</p>}
      <KeyValues
        rows={[
          [t("kDoshScore"), data?.score !== undefined ? `${show(data.score)}%` : ""],
          [t("kAnshik"), data?.is_anshik !== undefined ? (data.is_anshik ? t("kYes") : t("kNo")) : ""],
        ]}
      />
      {Object.keys(factors).length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-star">{t("kFactors")}</h3>
          <ul className="flex flex-col gap-1.5 text-sm text-mist">
            {Object.entries(factors).map(([planet, text]) => (
              <li key={planet}>
                <b className="text-star">{humanize(planet)}:</b> {show(text)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Friendship({ table, t }: { table?: Record<string, Record<string, string[]>>; t: T }) {
  if (!table || !Object.keys(table).length) return <Missing text={t("kSectionMissing")} />;
  return <Table head={[t("kPlanet"), t("kFriends"), t("kNeutral"), t("kEnemies")]} rows={Object.entries(table).map(([p, r]) => [p, list2(r?.Friends), list2(r?.Neutral), list2(r?.Enemies)])} />;
}

const humanize = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const show = (v: unknown): string => {
  if (v === null || v === undefined || v === "") return "–";
  if (Array.isArray(v)) return v.map(show).join(", ");
  if (typeof v === "object") return Object.values(v as Obj).map(show).join(", ");
  return String(v);
};

const yesNo = (v: unknown, t: T) => (typeof v === "boolean" ? (v ? t("kYes") : t("kNo")) : "–");

const list2 = (v: unknown) => (Array.isArray(v) && v.length ? v.join(", ") : "–");

const degree = (v: unknown) => (typeof v === "number" ? `${v.toFixed(2)}°` : show(v));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const date = (v: string, lang: Lang) => {
  if (!v) return "–";
  const m = /^\w{3}\s+(\w{3})\s+(\d{1,2})\s+(\d{4})/.exec(v.trim());
  const month = m ? MONTHS.indexOf(m[1]) : -1;
  if (!m || month < 0) return v;
  return new Date(Date.UTC(Number(m[3]), month, Number(m[2]))).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
