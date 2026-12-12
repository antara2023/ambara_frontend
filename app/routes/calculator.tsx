import { useMemo } from "react";
import { Link, redirect } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/calculator";
import { fetchCalculator, fetchCalculatorList, fetchKundliGenList, fetchMatchingList } from "~/lib/api.server";
import { buildHub, cardTitle, CORE,examKey, JAIMINI, SARKARI_GROUPS, type IconName } from "~/lib/catalog";
import { translate, useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { KUNDLI_GEN_PATH, KUNDLI_PAGES, KUNDLI_SLUG, kundliPage } from "~/lib/forms";
import { DOC_ALIASES, ogImagePath } from "~/lib/docCatalog";
import { KundliTabs } from "~/components/calc/KundliTabs";
import { buildSlugIndex } from "~/lib/links";
import { envFromMatches, faqsFromMarkdown, seo } from "~/lib/seo";
import type { CalculatorListItem, Lang } from "~/lib/types";
import { categoryDef } from "~/lib/western";
import { CalculatorForm } from "~/components/form/CalculatorForm";
import { DynamicForm } from "~/components/form/DynamicForm";
import { MatchingForm } from "~/components/form/MatchingForm";
import { Article, headingsOf } from "~/components/content/Article";
import { Faqs } from "~/components/content/Faqs";
import { Toc } from "~/components/content/Toc";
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
  const [content, list, otherList, matchingList, kundliGenList] = await Promise.all([
    fetchCalculator(params.slug ?? kslug, lang),
    fetchCalculatorList(lang),
    fetchCalculatorList(otherLang).catch(() => [] as CalculatorListItem[]),
    onKundliPage ? fetchMatchingList(lang) : Promise.resolve([] as CalculatorListItem[]),
    onKundliPage ? fetchKundliGenList(lang) : Promise.resolve([] as CalculatorListItem[]),
  ]);

  // Kundli matching lives only at /kundli-matching; other calculators only under /calculators
  if (content.formMode === "kundli") throw redirect(withLang(lang, KUNDLI_GEN_PATH), 301);
  const matching = content.formMode === "matching";
  if (matching && !onKundliPage) throw redirect(withLang(lang, kundliPage(content.slug)?.path ?? "/kundli-matching"));
  if (!matching && onKundliPage) throw new Response("Not found", { status: 404 });

  // Related calculators (plain links): neighbours from the same section; matching pages get the checks that go with them
  const hub = buildHub(list);
  const group = hub.sarkari.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const category = hub.categories.find((g) => g.items.some((c) => c.calculatorId === content.calculatorId));
  const pool = group ? group.items : category ? category.items : [...hub.core, ...hub.jaimini];
  const at = pool.findIndex((c) => c.calculatorId === content.calculatorId);
  const related = [1, 2, 3].map((n) => pool[(Math.max(at, 0) + n) % pool.length]).filter((c, i, a) => c && c.calculatorId !== content.calculatorId && a.indexOf(c) === i);

  const kpath = kundliPage(content.slug)?.path ?? "/kundli-matching";
  const self = matching ? kpath : `/calculators/${content.slug}`;
  // Only point to the other language when that page really exists (a missing one is a 404)
  const other = !content.alternate ? null : matching ? kpath : `/calculators/${content.alternate.slug}`;
  return {
    lang,
    content,
    related: (matching
      ? ["manglik", "nakshatra", "navamsa", "rashi"].map((word) => list.find((c) => c.slug.includes(word))).filter((c): c is CalculatorListItem => !!c)
      : related
    ).map((c) => ({ slug: c.slug, title: cardTitle(c) })),
    look: lookOf(content),
    // Kundli matching pages that are live (their tabs are shown)
    kundliAvailable: [...matchingList, ...kundliGenList].map((c) => c.slug),
    slugs: { [lang]: lite(list), [otherLang]: lite(otherList) } as Record<Lang, { slug: string; calculatorId: string }[]>,
    alternate: { en: lang === "en" ? self : other, hi: lang === "hi" ? self : other },
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  if (!loaderData) return [{ title: "Ambara" }];
  const { content, lang, alternate } = loaderData;
  const env = envFromMatches(matches);
  const name = content.hero?.h1 || content.name;
  const url = `${env?.siteUrl || ""}${lang === "hi" ? "/hi" : ""}${alternate[lang] ?? `/calculators/${content.slug}`}`;
  const description = content.seo?.metaDescription || content.hero?.subtitle;
  const publisher = { "@type": "Organization", name: "Ambara", url: env?.siteUrl || "" };
  return seo({
    env,
    ogType: content.contentMarkdown ? "article" : "website",
    jsonLd: [
      { "@type": "WebApplication", name, url, description, inLanguage: lang, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, publisher },
      ...(content.contentMarkdown
        ? [{ "@type": "Article", headline: name.slice(0, 110), description, inLanguage: lang, mainEntityOfPage: url, image: `${env?.siteUrl || ""}${ogImagePath(content.slug) || "/og/default.png"}`, author: publisher, publisher, ...(content.updatedAt ? { dateModified: content.updatedAt } : {}) }]
        : []),
    ],
    lang,
    path: alternate[lang] ?? `/calculators/${content.slug}`,
    alternatePath: { en: alternate.en ?? undefined, hi: alternate.hi ?? undefined },
    title: content.seo?.metaTitle || content.hero?.h1 || content.name,
    description: content.seo?.metaDescription || content.hero?.subtitle,
    image: ogImagePath(content.slug),
    imageAlt: content.hero?.h1 || content.name,
    faqs: content.faqs?.length ? content.faqs : faqsFromMarkdown(content.contentMarkdown),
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
      <section className={`mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-4 sm:px-6 sm:pt-8 lg:px-8 lg:pt-5 ${content.contentMarkdown && !matching ? "lg:grid-cols-[200px_minmax(0,1fr)]" : ""}`}>
        {content.contentMarkdown && !matching && (
          <aside className="hidden lg:block" aria-label={t("readArticle")}>
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
              <Toc headings={headings} />
            </div>
          </aside>
        )}
        <div className="min-w-0 space-y-5 sm:space-y-10 lg:space-y-6">
          <header>
            <nav aria-label="Breadcrumb" className="rise mb-3 flex flex-wrap items-center gap-1 text-sm text-haze sm:mb-6 lg:mb-2">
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
              <h1 className="rise font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-star [animation-delay:120ms] sm:text-5xl sm:leading-[1.1] lg:text-[2.1rem] lg:leading-[1.15]">{content.hero?.h1 || content.name}</h1>
            </div>
            {content.hero?.subtitle && <p className={`rise mt-2 line-clamp-2 ${matching ? "mx-auto max-w-3xl text-center" : "max-w-3xl"} text-base leading-relaxed text-mist [animation-delay:180ms] sm:mt-5 sm:line-clamp-none sm:text-lg lg:mt-2 lg:line-clamp-2 lg:text-base`}>{content.hero.subtitle}</p>}
            {matching && (
              <div className="rise mt-4 [animation-delay:220ms] sm:mt-7">
                <KundliTabs lang={lang} current={content.slug} available={kundliAvailable} />
              </div>
            )}
          </header>
          <div className={`rise [animation-delay:160ms] ${matching ? "" : "calc-form"}`}>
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


      {related.length > 0 && (
        <nav className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8" aria-labelledby="related">
          <h2 id="related" className="mb-4 font-display text-2xl font-semibold text-star">
            {lang === "hi" ? "संबंधित कैलकुलेटर" : "Related calculators"}
          </h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {related.map((c) => (
              <li key={c.slug}>
                <Link to={withLang(lang, `/calculators/${c.slug}`)} className="text-mist underline underline-offset-4 hover:text-star">
                  {c.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
