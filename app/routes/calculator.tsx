import { useMemo } from "react";
import { Link, redirect } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/calculator";
import { fetchCalculator, fetchCalculatorList } from "~/lib/api.server";
import { buildHub, CORE, examKey, JAIMINI, SARKARI_GROUPS, type IconName } from "~/lib/catalog";
import { translate, useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { KUNDLI_SLUG } from "~/lib/forms";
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
  "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=30",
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
  const onKundliPage = params.slug === undefined; // /kundli-matching has no :slug
  const [content, list, otherList] = await Promise.all([
    fetchCalculator(params.slug ?? KUNDLI_SLUG, lang),
    fetchCalculatorList(lang),
    fetchCalculatorList(otherLang).catch(() => [] as CalculatorListItem[]),
  ]);

  // Kundli matching lives only at /kundli-matching; other calculators only under /calculators
  const matching = content.formMode === "matching";
  if (matching && !onKundliPage) throw redirect(withLang(lang, "/kundli-matching"));
  if (!matching && onKundliPage) throw new Response("Not found", { status: 404 });

  // "Try next": neighbours from the same section
  const hub = buildHub(list);
  const group = hub.sarkari.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const category = hub.categories.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const pool = group ? group.items : category ? category.items : [...hub.core, ...hub.jaimini];
  const at = pool.findIndex((c) => c.calculatorId === content.calculatorId);
  const related = [1, 2, 3].map((n) => pool[(Math.max(at, 0) + n) % pool.length]).filter((c, i, a) => c && c.calculatorId !== content.calculatorId && a.indexOf(c) === i);

  const self = matching ? "/kundli-matching" : `/calculators/${content.slug}`;
  const other = matching ? "/kundli-matching" : content.alternate ? `/calculators/${content.alternate.slug}` : null;
  return {
    lang,
    content,
    related: related.map((c) => ({ ...c, ...lookOf(c) })),
    look: lookOf(content),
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
    faqs: content.faqs,
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      ...(content.formMode === "matching" ? [] : [{ name: translate(lang, "allCalculatorsTitle"), path: "/calculators" }]),
      { name: content.hero?.h1 || content.name, path: alternate[lang] ?? `/calculators/${content.slug}` },
    ],
  });
};

export default function CalculatorPage({ loaderData }: Route.ComponentProps) {
  const { content, lang, related, look, slugs } = loaderData;
  const t = useT();
  const slugIndex = useMemo(() => buildSlugIndex(slugs), [slugs]);
  const matching = content.formMode === "matching" && !!content.matchForm;
  const headings = useMemo(() => headingsOf(content.contentMarkdown || ""), [content.contentMarkdown]);

  return (
    <>
      {/* "On this page" is a sticky sidebar on the left; heading, form and article share one aligned column on the right */}
      <section className={`mx-auto grid max-w-7xl gap-10 px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12 ${content.contentMarkdown && !matching ? "lg:grid-cols-[200px_minmax(0,1fr)]" : ""}`}>
        {content.contentMarkdown && !matching && (
          <aside className="hidden lg:block" aria-label={t("readArticle")}>
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
              <Toc headings={headings} />
            </div>
          </aside>
        )}
        <div className="min-w-0 space-y-10">
          <header>
            <nav aria-label="Breadcrumb" className="rise mb-6 flex flex-wrap items-center gap-1 text-sm text-haze">
              <Link to={withLang(lang, matching ? "/" : "/calculators")} className="hover:text-star">
                {matching ? t("navHome") : t("navCalculators")}
              </Link>
              <ChevronRight size={14} />
              <span className="text-mist" aria-current="page">
                {content.hero?.h1?.split(/[:|–—]\s/)[0] || content.name}
              </span>
            </nav>
            <div className="flex items-center gap-5">
              <div className="rise shrink-0 [animation-delay:60ms]">
                <IconBadge name={look.icon} hue={look.hue} size={56} />
              </div>
              <h1 className="rise font-display text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-star [animation-delay:120ms] sm:text-5xl">{content.hero?.h1 || content.name}</h1>
            </div>
            {content.hero?.subtitle && <p className="rise mt-5 max-w-3xl text-lg leading-relaxed text-mist [animation-delay:180ms]">{content.hero.subtitle}</p>}
          </header>
          <div className="rise [animation-delay:160ms]">
            {content.formMode === "matching" && content.matchForm ? (
              <MatchingForm lang={lang} match={content.matchForm} />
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
