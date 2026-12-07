// The sitemap, split like Vedaz's: /sitemap.xml is an index that points to one file per section.
//   /pages.xml  /calculators-en.xml  /calculators-hi.xml  /kundli-matching.xml  /blogs.xml
// Everything is read from the database / WordPress on request, so new pages appear by themselves. Result and admin
// pages are never listed. "lastmod" is only given where a real edit date is known.
import { fetchCalculatorList, loadMatchingList } from "./api.server";
import { HIDDEN_IDS } from "./catalog";
import { serverEnv } from "./env.server";
import { kundliPage } from "./forms";
import { TOOLS } from "./tools";
import { fetchPosts } from "./wordpress.server";
import type { CalculatorListItem, Lang } from "./types";

export const SECTIONS = ["pages", "calculators-en", "calculators-hi", "kundli-matching", "blogs"] as const;
export type Section = (typeof SECTIONS)[number];

type Url = {
  path: string;
  lastmod?: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
  /** the same page in each language (hreflang) */
  alternates?: Partial<Record<Lang, string>>;
};

const day = (value?: string) => value?.slice(0, 10) || undefined;
const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** An English + Hindi page: one entry per language, each pointing at both */
const pair = (en: string | undefined, hi: string | undefined, rest: Omit<Url, "path" | "alternates">): Url[] =>
  [en, hi].filter((p): p is string => !!p).map((path) => ({ ...rest, path, alternates: { en, hi } }));

const listed = (c: CalculatorListItem) => !HIDDEN_IDS.has(c.calculatorId) && c.slug !== "love-calculator";

async function calculators(lang: Lang): Promise<Url[]> {
  const [en, hi] = await Promise.all([fetchCalculatorList("en"), fetchCalculatorList("hi")]);
  const enById = new Map(en.filter(listed).map((c) => [c.calculatorId, c]));
  const hiById = new Map(hi.filter(listed).map((c) => [c.calculatorId, c]));
  const path = (c: CalculatorListItem | undefined, l: Lang) => c && `${l === "hi" ? "/hi" : ""}/calculators/${c.slug}`;
  return [...(lang === "en" ? enById : hiById).values()].map((c) => ({
    path: path(c, lang)!,
    lastmod: day(c.updatedAt),
    changefreq: "weekly",
    priority: c.listing?.group === "popular" ? "0.9" : "0.7",
    alternates: { en: path(enById.get(c.calculatorId), "en"), hi: path(hiById.get(c.calculatorId), "hi") },
  }));
}

async function kundli(): Promise<Url[]> {
  const [en, hi] = await Promise.all([loadMatchingList("en"), loadMatchingList("hi")]);
  return en.flatMap((c) => {
    const path = kundliPage(c.slug)!.path;
    const hasHindi = hi.some((h) => h.slug === c.slug);
    return pair(path, hasHindi ? `/hi${path}` : undefined, { lastmod: day(c.updatedAt), changefreq: "weekly", priority: c.slug === "kundli-matching" ? "0.9" : "0.8" });
  });
}

// Each post is listed once, at its English address: /hi/blog/... shows the same WordPress text
async function blogs(): Promise<Url[]> {
  // A WordPress that is down must be an error ("try again later"), not a sitemap with no posts
  const load = async (page: number) => {
    const result = await fetchPosts({ page, perPage: 100 });
    if (result.failed) throw new Response("Blog posts are not available right now", { status: 503 });
    return result;
  };
  const first = await load(1);
  const posts = [...first.posts];
  for (let page = 2; page <= Math.min(first.totalPages, 50); page++) posts.push(...(await load(page)).posts);
  if (!posts.length) return [];
  // The blog list pages are listed only once there is something on them (empty ones are "noindex")
  const latest = day(newest(posts.map((p) => p.modified)));
  return [
    ...pair("/blogs", "/hi/blogs", { lastmod: latest, changefreq: "daily", priority: "0.7" }),
    ...posts.map((p): Url => ({ path: `/blog/${p.slug}`, lastmod: day(p.modified), changefreq: "monthly", priority: "0.6" })),
  ];
}

const pages = (): Url[] => [
  ...pair("/", "/hi", { changefreq: "daily", priority: "1.0" }),
  ...pair("/calculators", "/hi/calculators", { changefreq: "weekly", priority: "0.9" }),
  ...pair("/calculators/love-calculator", "/hi/calculators/love-calculator", { changefreq: "monthly", priority: "0.8" }),
  ...pair("/lumi", undefined, { changefreq: "monthly", priority: "0.6" }),
  ...TOOLS.flatMap((t) => pair(`/tools/${t.slug}`, `/hi/tools/${t.slug}`, { changefreq: "monthly", priority: "0.7" })),
];

export function sectionUrls(section: Section): Promise<Url[]> | Url[] {
  if (section === "pages") return pages();
  if (section === "kundli-matching") return kundli();
  if (section === "blogs") return blogs();
  return calculators(section === "calculators-hi" ? "hi" : "en");
}

const xml = (body: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="/sitemap-style.xsl"?>\n${body}`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });

export function urlsetResponse(urls: Url[]) {
  const site = serverEnv.siteUrl;
  const rows = urls.map((u) => {
    const links = (["en", "hi"] as const)
      .filter((l) => u.alternates?.[l])
      .map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(site + u.alternates![l])}"/>`)
      .join("");
    return `  <url><loc>${esc(site + u.path)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ""}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority>${links}</url>`;
  });
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${rows.join("\n")}\n</urlset>`);
}

/** The index: the sections that have pages, each with the date of its latest edit. A section that cannot be read just
 *  now stays listed (its own file answers with an error), so it never silently disappears. */
export async function indexResponse() {
  const site = serverEnv.siteUrl;
  const sections = await Promise.all(
    SECTIONS.map(async (name) => ({ name, urls: await Promise.resolve().then(() => sectionUrls(name)).catch(() => null) })),
  );
  const rows = sections
    .filter((s) => !s.urls || s.urls.length)
    .map((s) => {
      const lastmod = newest((s.urls ?? []).map((u) => u.lastmod));
      return `  <sitemap><loc>${esc(`${site}/${s.name}.xml`)}</loc>${lastmod ? `<lastmod>${esc(lastmod)}</lastmod>` : ""}</sitemap>`;
    });
  return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</sitemapindex>`);
}
