// Meta tags for every page: title, description, canonical + hreflang (EN/HI), Open Graph, robots, JSON-LD.
// Until ALLOW_INDEXING=true, every page is "noindex" so the copied articles never compete with Vedaz in search.
import type { MetaDescriptor } from "react-router";
import type { Faq, Lang, PublicEnv } from "./types";

type SeoInput = {
  env: PublicEnv | undefined;
  lang: Lang;
  title: string;
  description?: string;
  /** Path of this page without the language prefix, e.g. "/calculators/nakshatra-calculator" */
  path: string;
  /** Path of the other-language page (without its prefix); omit when that page does not exist */
  alternatePath?: Record<Lang, string | undefined>;
  noindex?: boolean;
  faqs?: Faq[];
  breadcrumbs?: { name: string; path: string }[];
  /** Share image: a path on this site ("/og/x.png") or a full URL. Omit for the default Ambara image. */
  image?: string;
  imageAlt?: string;
  /** Open Graph type; "article" for blog posts */
  ogType?: "website" | "article";
  /** Blog posts: published/modified time, author and section for Open Graph "article" tags */
  article?: { publishedTime?: string; modifiedTime?: string; author?: string; section?: string };
  /** Extra JSON-LD objects (e.g. BlogPosting) */
  jsonLd?: Record<string, unknown>[];
};

const BRAND = "Ambara";

const absolute = (src: string, site: string) => (/^https?:\/\//i.test(src) ? src : `${site}${src.startsWith("/") ? "" : "/"}${src}`);

export function seo({ env, lang, title, description, path, alternatePath, noindex, faqs, breadcrumbs, image, imageAlt, ogType = "website", article, jsonLd }: SeoInput): MetaDescriptor[] {
  const site = env?.siteUrl || "";
  const url = (l: Lang, p: string) => `${site}${l === "hi" ? (p === "/" ? "/hi" : `/hi${p}`) : p}`;
  const canonical = url(lang, path);
  const fullTitle = title.includes(BRAND) ? title : `${title} | ${BRAND}`;
  const indexable = env?.allowIndexing && !noindex;

  const tags: MetaDescriptor[] = [
    { title: fullTitle },
    { name: "robots", content: indexable ? "index, follow, max-image-preview:large" : "noindex, nofollow" },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:site_name", content: BRAND },
    { property: "og:type", content: ogType },
    { property: "og:title", content: fullTitle },
    { property: "og:url", content: canonical },
    { property: "og:locale", content: lang === "hi" ? "hi_IN" : "en_IN" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
  ];
  // Share image (WhatsApp, Facebook, X, LinkedIn need an absolute https URL; ours are 1200x630)
  const shareImage = absolute(image || "/og/default.png", site);
  tags.push(
    { property: "og:image", content: shareImage },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: imageAlt || fullTitle },
    { name: "twitter:image", content: shareImage },
  );
  if (env?.googleSiteVerification) {
    tags.push({ name: "google-site-verification", content: env.googleSiteVerification });
  }
  if (description) {
    tags.push({ name: "description", content: description }, { property: "og:description", content: description }, { name: "twitter:description", content: description });
  }

  const alt = alternatePath ?? { en: path, hi: path };
  if (alt.en) tags.push({ tagName: "link", rel: "alternate", hrefLang: "en", href: url("en", alt.en) });
  if (alt.hi) tags.push({ tagName: "link", rel: "alternate", hrefLang: "hi", href: url("hi", alt.hi) });
  if (alt.en) tags.push({ tagName: "link", rel: "alternate", hrefLang: "x-default", href: url("en", alt.en) });

  if (article) {
    if (article.publishedTime) tags.push({ property: "article:published_time", content: article.publishedTime });
    if (article.modifiedTime) tags.push({ property: "article:modified_time", content: article.modifiedTime });
    if (article.author) tags.push({ property: "article:author", content: article.author });
    if (article.section) tags.push({ property: "article:section", content: article.section });
  }
  for (const obj of jsonLd ?? []) tags.push({ "script:ld+json": { "@context": "https://schema.org", ...obj } });

  if (faqs?.length) {
    tags.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
      },
    });
  }
  if (breadcrumbs?.length) {
    tags.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, item: url(lang, b.path) })),
      },
    });
  }
  return tags;
}

/** The public settings from the root loader, for use inside meta functions. */
export const envFromMatches = (matches: readonly ({ id: string; loaderData?: unknown } | undefined)[]): PublicEnv | undefined =>
  (matches.find((m) => m?.id === "root")?.loaderData as { env?: PublicEnv } | undefined)?.env;
