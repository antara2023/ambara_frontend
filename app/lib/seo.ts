// Meta tags for every page: title, description, canonical + hreflang (EN/HI), Open Graph, robots, JSON-LD.
// Until ALLOW_INDEXING=true, every page is "noindex" so the copied articles never compete with Vedaz in search.
import { HINDI_ENABLED } from "./paths";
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

const imageMime = (src: string): string | undefined => {
  const clean = src.split(/[?#]/)[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".gif")) return "image/gif";
  return undefined;
};

export function seo({ env, lang, title, description, path, alternatePath, noindex, faqs, breadcrumbs, image, imageAlt, ogType = "website", article, jsonLd }: SeoInput): MetaDescriptor[] {
  const site = env?.siteUrl || "";
  const url = (l: Lang, p: string) => `${site}${l === "hi" ? (p === "/" ? "/hi" : `/hi${p}`) : p}`;
  const canonical = url(lang, path);
  const fullTitle = title.includes(BRAND) ? title : `${title} | ${BRAND}`;
  const indexable = env?.allowIndexing && !noindex;

  const tags: MetaDescriptor[] = [
    { title: fullTitle },
    // A single page kept out of search still lets its links be followed; before launch nothing is followed
    { name: "robots", content: indexable ? "index, follow, max-image-preview:large" : env?.allowIndexing ? "noindex, follow" : "noindex, nofollow" },
    { tagName: "link", rel: "canonical", href: canonical },
    { property: "og:site_name", content: BRAND },
    { property: "og:type", content: ogType },
    { property: "og:title", content: fullTitle },
    { property: "og:url", content: canonical },
    { property: "og:locale", content: lang === "hi" ? "hi_IN" : "en_IN" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: fullTitle },
  ];
  // Share image (WhatsApp, Facebook, X, LinkedIn need an absolute https URL; local /og/*.png assets are 1200x630)
  const rawImage = image || "/og/default.png";
  const shareImage = absolute(rawImage, site);
  const isLocalOg = rawImage.startsWith("/og/");
  const mime = imageMime(shareImage);
  tags.push({ property: "og:image", content: shareImage });
  if (shareImage.startsWith("https://")) {
    tags.push({ property: "og:image:secure_url", content: shareImage });
  }
  if (mime) {
    tags.push({ property: "og:image:type", content: mime });
  }
  if (isLocalOg) {
    tags.push({ property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" });
  }
  tags.push({ property: "og:image:alt", content: imageAlt || fullTitle }, { name: "twitter:image", content: shareImage });
  // google-site-verification is set once, in root.tsx
  if (description) {
    tags.push({ name: "description", content: description }, { property: "og:description", content: description }, { name: "twitter:description", content: description });
  }

  const alt = alternatePath ?? { en: path, hi: path };
  if (alt.en) tags.push({ tagName: "link", rel: "alternate", hrefLang: "en", href: url("en", alt.en) });
  if (HINDI_ENABLED && alt.hi) tags.push({ tagName: "link", rel: "alternate", hrefLang: "hi", href: url("hi", alt.hi) });
  if (alt.en) tags.push({ tagName: "link", rel: "alternate", hrefLang: "x-default", href: url("en", alt.en) });

  if (article) {
    if (article.publishedTime) tags.push({ property: "article:published_time", content: article.publishedTime });
    if (article.modifiedTime) tags.push({ property: "article:modified_time", content: article.modifiedTime });
    if (article.author) tags.push({ property: "article:author", content: article.author });
    if (article.section) tags.push({ property: "article:section", content: article.section });
  }
  for (const obj of jsonLd ?? []) tags.push({ "script:ld+json": { "@context": "https://schema.org", ...obj } });

  const validFaqs = (faqs ?? []).filter((f) => f.question?.trim() && f.answer?.trim());
  if (validFaqs.length) {
    tags.push({
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: validFaqs.map((f) => ({
          "@type": "Question",
          name: f.question.trim(),
          acceptedAnswer: { "@type": "Answer", text: f.answer.trim() },
        })),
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

const plain = (s: string) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();

/** Questions written inside an article, under a "Frequently Asked Questions" heading, as "**Question?**" or "### Question?"
 *  followed by the answer. Used for the FAQ schema when the page has none in its FAQ fields. */
export function faqsFromMarkdown(markdown = ""): Faq[] {
  const faqs: Faq[] = [];
  let inside = false;
  let current: Faq | null = null;
  const close = () => {
    if (current?.question && current.answer) faqs.push({ question: current.question, answer: plain(current.answer) });
    current = null;
  };
  for (const line of markdown.split(/\r?\n/)) {
    const section = /^#{1,2}\s+(.*)$/.exec(line);
    if (section) {
      close();
      inside = /frequently asked|faq|अक्सर पूछे/i.test(section[1]);
      continue;
    }
    if (!inside) continue;
    const question = /^(?:#{3,4}\s+(.+\?)|\*\*(.+\?)\*\*)\s*(.*)$/.exec(line.trim());
    if (question) {
      close();
      current = { question: plain(question[1] || question[2]), answer: question[3] };
    } else if (current && line.trim()) current.answer += ` ${line.trim()}`;
  }
  close();
  return faqs;
}

/** The public settings from the root loader, for use inside meta functions. */
export const envFromMatches = (matches: readonly ({ id: string; loaderData?: unknown } | undefined)[]): PublicEnv | undefined =>
  (matches.find((m) => m?.id === "root")?.loaderData as { env?: PublicEnv } | undefined)?.env;
