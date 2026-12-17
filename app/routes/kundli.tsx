import { useMemo } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/kundli";
import { fetchCalculator, fetchMatchingList } from "~/lib/api.server";
import { defaultKundliForms, KUNDLI_GEN_PATH, KUNDLI_GEN_SLUG } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { langFromRequest, withLang } from "~/lib/lang";
import { buildSlugIndex } from "~/lib/links";
import { envFromMatches, faqsFromMarkdown, seo } from "~/lib/seo";
import { DynamicForm } from "~/components/form/DynamicForm";
import { KundliTabs } from "~/components/calc/KundliTabs";
import { Article, headingsOf } from "~/components/content/Article";
import { Faqs } from "~/components/content/Faqs";
import { Toc } from "~/components/content/Toc";
import { IconBadge } from "~/components/ui/Icon";
import { Reveal } from "~/components/ui/Reveal";

export const headers: Route.HeadersFunction = () => ({
  "Cache-Control": "no-cache",
});

const DEFAULT_KUNDLI_CONTENT = {
  slug: KUNDLI_GEN_SLUG,
  name: "Free Kundli",
  formMode: "kundli" as const,
  hero: {
    h1: "Free Kundli",
    subtitle: "Generate your complete Vedic Janam Kundli with D1, D9, KP system, Dashas, Yogas, and Dosha reports.",
  },
  seo: {
    metaTitle: "Free Kundli — Online Janam Kundli & Vedic Birth Chart | Ambara",
    metaDescription: "Generate your free online Vedic Janam Kundli with D1, D9 Navamsa, KP planets, Vimshottari Dasha, Yogas, and Mangal Dosha analysis.",
  },
  forms: [],
  faqs: [],
  contentMarkdown: "",
  alternate: false,
};

export async function loader({ request }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const [fetched, matchingList] = await Promise.all([
    fetchCalculator(KUNDLI_GEN_SLUG, lang).catch((err) => {
      if (err instanceof Response && err.status === 410) throw err;
      return null;
    }),
    fetchMatchingList(lang).catch(() => []),
  ]);
  const content = fetched?.formMode === "kundli" ? fetched : DEFAULT_KUNDLI_CONTENT;
  return {
    lang,
    content,
    kundliAvailable: [KUNDLI_GEN_SLUG, ...matchingList.map((c) => c.slug)],
    alternate: { en: lang === "en" || content.alternate ? KUNDLI_GEN_PATH : null, hi: lang === "hi" || content.alternate ? KUNDLI_GEN_PATH : null },
  };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  if (!loaderData) return [{ title: "Ambara" }];
  const { content, lang, alternate } = loaderData;
  const env = envFromMatches(matches);
  const name = content.hero?.h1 || content.name;
  const url = `${env?.siteUrl || ""}${lang === "hi" ? "/hi" : ""}${KUNDLI_GEN_PATH}`;
  const description = content.seo?.metaDescription || content.hero?.subtitle;
  const publisher = { "@type": "Organization", name: "Ambara", url: env?.siteUrl || "" };
  return seo({
    env,
    ogType: content.contentMarkdown ? "article" : "website",
    jsonLd: [{ "@type": "WebApplication", name, url, description, inLanguage: lang, applicationCategory: "LifestyleApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, publisher }],
    lang,
    path: KUNDLI_GEN_PATH,
    alternatePath: { en: alternate.en ?? undefined, hi: alternate.hi ?? undefined },
    title: content.seo?.metaTitle || name,
    description,
    imageAlt: name,
    faqs: content.faqs?.length ? content.faqs : faqsFromMarkdown(content.contentMarkdown),
    breadcrumbs: [
      { name: "Ambara", path: "/" },
      { name, path: KUNDLI_GEN_PATH },
    ],
  });
};

export default function KundliPage({ loaderData }: Route.ComponentProps) {
  const { content, lang, kundliAvailable } = loaderData;
  const t = useT();
  const slugIndex = useMemo(() => buildSlugIndex({}), []);
  const headings = useMemo(() => headingsOf(content.contentMarkdown || ""), [content.contentMarkdown]);
  const forms = content.forms?.length ? content.forms : defaultKundliForms(lang);

  return (
    <>
      <section className={`mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-4 sm:px-6 sm:pt-8 lg:px-8 lg:pt-5 ${content.contentMarkdown ? "lg:grid-cols-[200px_minmax(0,1fr)]" : ""}`}>
        {content.contentMarkdown && (
          <aside className="hidden lg:block" aria-label={t("readArticle")}>
            <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
              <Toc headings={headings} />
            </div>
          </aside>
        )}
        <div className="min-w-0 space-y-5 sm:space-y-10 lg:space-y-6">
          <header>
            <nav aria-label="Breadcrumb" className="rise mb-3 flex flex-wrap items-center gap-1 text-sm text-haze sm:mb-6 lg:mb-2">
              <Link to={withLang(lang, "/")} className="hover:text-star">
                {t("navHome")}
              </Link>
              <ChevronRight size={14} />
              <span className="text-mist" aria-current="page">
                {t("navFreeKundli")}
              </span>
            </nav>
            <div className="flex items-center gap-5">
              <div className="rise hidden shrink-0 [animation-delay:60ms] sm:block">
                <IconBadge name="sparkles" hue={40} size={56} />
              </div>
              <h1 className="rise font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-star [animation-delay:120ms] sm:text-5xl sm:leading-[1.1] lg:text-[2.1rem] lg:leading-[1.15]">{content.hero?.h1 || content.name}</h1>
            </div>
            {content.hero?.subtitle && <p className="rise mt-2 max-w-3xl text-base leading-relaxed text-mist [animation-delay:180ms] sm:mt-5 sm:text-lg lg:mt-2 lg:text-base">{content.hero.subtitle}</p>}
            <div className="rise mt-4 [animation-delay:220ms] sm:mt-7">
              <KundliTabs lang={lang} current={KUNDLI_GEN_SLUG} available={kundliAvailable} />
            </div>
          </header>
          <div className="calc-form rise [animation-delay:160ms]">
            <DynamicForm slug={content.slug} lang={lang} forms={forms} resultPath={`${KUNDLI_GEN_PATH}/result`} />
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
    </>
  );
}
