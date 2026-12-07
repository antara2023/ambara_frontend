import { useMemo } from "react";
import { Link, redirect } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/calculator";
import { fetchCalculator, fetchCalculatorList, fetchMatchingList } from "~/lib/api.server";
import { buildHub, CORE, examKey, JAIMINI, SARKARI_GROUPS, type IconName } from "~/lib/catalog";
import { translate, useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { KUNDLI_PAGES, KUNDLI_SLUG, kundliPage } from "~/lib/forms";
import { DOC_ALIASES, ogImagePath } from "~/lib/docCatalog";
import { KundliTabs } from "~/components/calc/KundliTabs";
import { buildSlugIndex } from "~/lib/links";
import { envFromMatches, seo } from "~/lib/seo";
import type { CalculatorListItem, Lang } from "~/lib/types";
import { categoryDef } from "~/lib/western";
import { CalculatorForm } from "~/components/form/CalculatorForm";
import { DynamicForm } from "~/components/form/DynamicForm";
import { MatchingForm } from "~/components/form/MatchingForm";
import { Article, headingsOf } from "~/components/content/Article";
import { Faqs } from "~/components/content/Faqs";
import { Toc } from "~/components/content/Toc";
import { CalculatorCard } from "~/components/calc/Cards";
import { IconBadge } from "~/components/ui/Icon";
import { Reveal } from "~/components/ui/Reveal";

export const headers: Route.HeadersFunction = () => ({
  // Always check with the server so a change saved in the admin shows on the next load (no CDN holds old copies)
  "Cache-Control": "no-cache",
});

const lite = (l: CalculatorListItem[]) => l.map(({ slug, calculatorId }) => ({ slug, calculatorId }));

function lookOf(c: Pick<CalculatorListItem, "calculatorId"> & Partial<CalculatorListItem>): { icon: IconName; hue: number } {
  const def = categoryDef(c.calculatorId) || [...CORE, ...JAIMINI].find((d) => d.id === c.calculatorId);
  if (def) return def;
  const group = SARKARI_GROUPS.find((g) => g.exams.includes(examKey(c)));
  return group ? { icon: group.icon, hue: group.hue } : { icon: "sparkles", hue: 250 };
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const otherLang: Lang = lang === "en" ? "hi" : "en";
  const onKundliPage = params.slug === undefined; // the Kundli matching pages have no :slug
  const kslug = params.page ?? KUNDLI_SLUG;
  if (onKundliPage && !kundliPage(kslug)) throw new Response("Not found", { status: 404 });
  // An address from the doc whose calculator has another slug here (e.g. /calculators/manglik-calculator) goes to the real page
  const aliases = params.slug ? DOC_ALIASES[params.slug] : undefined;
  if (aliases) {
    const all = await fetchCalculatorList(lang);
    if (!all.some((c) => c.slug === params.slug)) {
      const target = aliases.map((a) => all.find((c) => c.slug === a || c.calculatorId === a)).find(Boolean);
      if (target) throw redirect(withLang(lang, `/calculators/${target.slug}`));
    }
  }
  const [content, list, otherList, matchingList] = await Promise.all([
    fetchCalculator(params.slug ?? kslug, lang),
    fetchCalculatorList(lang),
    fetchCalculatorList(otherLang).catch(() => [] as CalculatorListItem[]),
    onKundliPage ? fetchMatchingList(lang) : Promise.resolve([] as CalculatorListItem[]),
  ]);

  // Kundli matching lives only at /kundli-matching; other calculators only under /calculators
  const matching = content.formMode === "matching";
  if (matching && !onKundliPage) throw redirect(withLang(lang, kundliPage(content.slug)?.path ?? "/kundli-matching"));
  if (!matching && onKundliPage) throw new Response("Not found", { status: 404 });

  // "Try next": neighbours from the same section
  const hub = buildHub(list);
  const group = hub.sarkari.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const category = hub.categories.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const pool = group ? group.items : category ? category.items : [...hub.core, ...hub.jaimini];
  const at = pool.findIndex((c) => c.calculatorId === content.calculatorId);
  const related = [1, 2, 3].map((n) => pool[(Math.max(at, 0) + n) % pool.length]).filter((c, i, a) => c && c.calculatorId !== content.calculatorId && a.indexOf(c) === i);

  const kpath = kundliPage(content.slug)?.path ?? "/kundli-matching";
  const self = matching ? kpath : `/calculators/${content.slug}`;
  const other = matching ? kpath : content.alternate ? `/calculators/${content.alternate.slug}` : null;
  return {
    lang,
    content,
    related: related.map((c) => ({ ...c, ...lookOf(c) })),
    look: lookOf(content),
    // Kundli matching pages that are live (their tabs are shown)
    kundliAvailable: matchingList.map((c) => c.slug),
    slugs: { [lang]: lite(list), [otherLang]: lite(otherList) } as Record<Lang, { slug: string; calculatorId: string }[]>,
    alternate: { en: lang === "en" ? self : other, hi: lang === "hi" ? self : other },
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  if (!loaderData) return [{ title: "Ambara" }];
  const { content, lang, alternate } = loaderData;
  return seo({
    env: envFromMatches(matches),
    lang,
    path: alternate[lang] ?? `/calculators/${content.slug}`,
    alternatePath: { en: alternate.en ?? undefined, hi: alternate.hi ?? undefined },
    title: content.seo?.metaTitle || content.hero?.h1 || content.name,
    description: content.seo?.metaDescription || content.hero?.subtitle,
    image: ogImagePath(content.slug),
    imageAlt: content.hero?.h1 || content.name,
    faqs: content.faqs,
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      ...(content.formMode === "matching" ? [] : [{ name: translate(lang, "allCalculatorsTitle"), path: "/calculators" }]),
      { name: content.hero?.h1 || content.name, path: alternate[lang] ?? `/calculators/${content.slug}` },
    ],
  });
};

export default function CalculatorPage({ loaderData }: Route.ComponentProps) {
  const { content, lang, related, look, slugs, kundliAvailable } = loaderData;
  const t = useT();
  const slugIndex = useMemo(() => buildSlugIndex(slugs), [slugs]);
  const matching = content.formMode === "matching" && !!content.matchForm;
  const headings = useMemo(() => headingsOf(content.contentMarkdown || ""), [content.contentMarkdown]);

  return (
    <>
      {/* "On this page" is a sticky sidebar on the left; heading, form and article share one aligned column on the right */}
      <section className={`mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-4 sm:px-6 sm:pt-8 lg:px-8 lg:pt-12 ${content.contentMarkdown && !matching ? "lg:grid-cols-[200px_minmax(0,1fr)]" : ""}`}>
        {content.contentMarkdown && !matching && (
          <aside className="hidden lg:block" aria-label={t("readArticle")}>
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
              <Toc headings={headings} />
            </div>
          </aside>
        )}
        <div className="min-w-0 space-y-5 sm:space-y-10">
          <header>
            <nav aria-label="Breadcrumb" className="rise mb-3 flex flex-wrap items-center gap-1 text-sm text-haze sm:mb-6">
              <Link to={withLang(lang, matching ? "/" : "/calculators")} className="hover:text-star">
                {matching ? t("navHome") : t("navCalculators")}
              </Link>
              <ChevronRight size={14} />
              {matching && content.slug !== KUNDLI_SLUG && (
                <>
                  <Link to={withLang(lang, "/kundli-matching")} className="hover:text-star">
                    {t("navKundli")}
                  </Link>
                  <ChevronRight size={14} />
                </>
              )}
              <span className="text-mist" aria-current="page">
                {matching ? kundliPage(content.slug)?.label : content.hero?.h1?.split(/[:|–—]\s/)[0] || content.name}
              </span>
            </nav>
            <div className={`flex items-center gap-5 ${matching ? "justify-center text-center" : ""}`}>
              {!matching && (
                <div className="rise hidden shrink-0 [animation-delay:60ms] sm:block">
                  <IconBadge name={look.icon} hue={look.hue} size={56} />
                </div>
              )}
              <h1 className="rise font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-star [animation-delay:120ms] sm:text-5xl sm:leading-[1.1]">{content.hero?.h1 || content.name}</h1>
            </div>
            {content.hero?.subtitle && <p className={`rise mt-2 line-clamp-2 ${matching ? "mx-auto max-w-3xl text-center" : "max-w-3xl"} text-base leading-relaxed text-mist [animation-delay:180ms] sm:mt-5 sm:line-clamp-none sm:text-lg`}>{content.hero.subtitle}</p>}
            {matching && (
              <div className="rise mt-4 [animation-delay:220ms] sm:mt-7">
                <KundliTabs lang={lang} current={content.slug} available={kundliAvailable} />
              </div>
            )}
          </header>
          <div className="rise [animation-delay:160ms]">
            {content.formMode === "matching" && content.matchForm ? (
              <MatchingForm lang={lang} match={content.matchForm} resultPath={`${kundliPage(content.slug)?.path ?? "/kundli-matching"}/result`} />
            ) : content.forms?.length ? (
              <DynamicForm slug={content.slug} lang={lang} forms={content.forms} />
            ) : (
              <CalculatorForm slug={content.slug} lang={lang} customFields={content.customFields || []} calculatorType={content.compute?.calculatorType} />
            )}
          </div>
          {content.contentMarkdown && (
            <div className="panel min-w-0 p-6 sm:p-10">
              <Article markdown={content.contentMarkdown} slugIndex={slugIndex} />
            </div>
          )}
        </div>
      </section>

      {content.faqs?.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="faq">
          <Reveal>
            <h2 id="faq" className="mb-8 text-center font-display text-3xl font-semibold text-star">
              {t("faqTitle")}
            </h2>
          </Reveal>
          <Faqs faqs={content.faqs} />
        </section>
      )}


      {/* Try next section commented out. To restore: uncomment below.
      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="related">
          <h2 id="related" className="mb-6 font-display text-2xl font-semibold text-star">
            {t("related")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((c, i) => (
              <Reveal key={c.calculatorId} delay={i * 0.06} className="h-full">
                <CalculatorCard item={c} lang={lang} icon={c.icon} hue={c.hue} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
      */}
    </>
  );
}
