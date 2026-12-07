import { useDeferredValue, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import { useT } from "~/lib/i18n";
import { buildDocHub } from "~/lib/docCatalog";
import { TOOLS } from "~/lib/tools";
import type { CalculatorListItem, Lang } from "~/lib/types";
import { Reveal } from "~/components/ui/Reveal";
import { ColorCard, ToolCard } from "./Cards";

function SectionHead({ id, title, text, color }: { id: string; title: string; text: string; color?: string }) {
  return (
    <Reveal className="mb-5 max-w-2xl">
      <h2 id={id} className="scroll-mt-24 flex items-center gap-3 font-display text-2xl font-semibold tracking-tight text-star sm:text-3xl">
        {color && <span aria-hidden className="h-4 w-4 shrink-0 rounded-full border-2 border-[#1b1206]/70" style={{ background: color }} />}
        {title}
      </h2>
      <p className="mt-1.5 text-mist">{text}</p>
    </Reveal>
  );
}

const normalise = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");

function matches(item: { title: string; path: string; description: string }, q: string) {
  const hay = normalise(`${item.title} ${item.path} ${item.description}`);
  return normalise(q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

export function Hub({ list, matching, lang, sections = ["popular", "categories"], header }: { list: CalculatorListItem[]; matching?: CalculatorListItem[]; lang: Lang; sections?: string[]; header?: React.ReactNode }) {
  const t = useT();
  const hub = useMemo(() => buildDocHub(list, lang, matching), [list, lang, matching]);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all"); // "all" or a category key
  const q = useDeferredValue(query.trim());

  const results = useMemo(() => {
    if (!q) return null;
    const all = hub.categories.flatMap((c) => c.items);
    return {
      calculators: all.filter((c) => matches(c, q)),
      // The /tools/* pages are retired (410 Gone), so search does not offer them. To restore: use the filter below.
      // tools: TOOLS.filter((tool) => normalise(`${tool.title.en} ${tool.title.hi} ${tool.tag.en}`).includes(normalise(q))),
      tools: [] as typeof TOOLS,
    };
  }, [q, hub]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Search */}
      <div className="relative z-30 mb-8 flex flex-col gap-5 pt-6 sm:pt-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        {header}
        <label className="panel relative mx-auto flex w-full max-w-2xl items-center lg:mx-0 lg:max-w-md lg:shrink-0 xl:max-w-lg gap-3 !rounded-full !bg-night/80 px-5 py-1.5 focus-within:border-gold/60">
          <Search size={18} className="shrink-0 text-gold" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full bg-transparent py-2.5 text-star outline-none placeholder:text-haze [&::-webkit-search-cancel-button]:hidden"
            aria-label={t("searchPlaceholder")}
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear search" className="text-haze hover:text-star">
              <X size={18} />
            </button>
          )}
        </label>
      </div>

      {/* Category tabs: All, then one per category with its colour dot and how many calculators it has */}
      {sections.includes("categories") && !results && hub.categories.length > 1 && (
        <nav aria-label="Categories" className="pop-chips !static !mx-0 !mb-8 !mt-0 !flex-nowrap !gap-1.5 overflow-x-auto xl:!gap-2 !bg-transparent !px-0 !py-1 pb-2">
          {[{ key: "all", title: t("allTab"), color: "", count: hub.categories.reduce((n, c) => n + c.items.length, 0) }, ...hub.categories.map((c) => ({ key: c.key, title: c.title, color: c.color, count: c.items.length }))].map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setTab(c.key)}
              aria-pressed={tab === c.key}
              className="pop-chip !gap-1.5 !px-3 !text-[0.84rem] xl:!px-3.5 xl:!text-[0.88rem]"
              style={tab === c.key ? { background: "#ffd66b", color: "#1b1206", boxShadow: "3px 3px 0 var(--p-shadow)" } : undefined}
            >
              {c.color && <span className="pop-dot" style={{ background: c.color }} />}
              {c.key === "more" ? t("moreTab") : c.title}
              <span className="pop-mono text-xs">{c.count}</span>
            </button>
          ))}
        </nav>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {results ? (
          <motion.section key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} aria-live="polite">
            {results.calculators.length + results.tools.length === 0 ? (
              <p className="py-16 text-center text-mist">{t("noMatches")}</p>
            ) : (
              <div className="space-y-10">
                {results.tools.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {results.tools.map((tool) => <ToolCard key={tool.slug} tool={tool} lang={lang} />)}
                  </div>
                )}
                {results.calculators.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {results.calculators.map((c) => <ColorCard key={c.id} item={c} lang={lang} />)}
                  </div>
                )}
              </div>
            )}
          </motion.section>
        ) : (
          <motion.div key="sections" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-14">
            {/* Most popular: a shortcut to cards that also appear in their category (same link and title) */}
            {sections.includes("popular") && tab === "all" && hub.popular.length > 0 && (
              <section aria-labelledby="popular">
                <SectionHead id="popular" title={t("sectionPopular")} text={t("sectionPopularText")} />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {hub.popular.map((c, i) => (
                    <Reveal key={c.id} delay={(i % 3) * 0.06} className="h-full">
                      <ColorCard item={c} lang={lang} big />
                    </Reveal>
                  ))}
                </div>
              </section>
            )}

            {sections.includes("categories") &&
              hub.categories.filter((cat) => tab === "all" || cat.key === tab).map((cat) => (
                <section key={cat.key} aria-labelledby={cat.key}>
                  <SectionHead id={cat.key} title={cat.title} text={cat.text} color={cat.color} />
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {cat.items.map((c, i) => (
                      <Reveal key={c.id} delay={(i % 3) * 0.06} className="h-full">
                        <ColorCard item={c} lang={lang} />
                      </Reveal>
                    ))}
                  </div>
                </section>
              ))}

            {sections.includes("tools") && (
              <section aria-labelledby="tools">
                <SectionHead id="tools" title={t("sectionTools")} text={t("sectionToolsText")} />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {TOOLS.map((tool, i) => (
                    <Reveal key={tool.slug} delay={i * 0.05} className="h-full">
                      <ToolCard tool={tool} lang={lang} />
                    </Reveal>
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
