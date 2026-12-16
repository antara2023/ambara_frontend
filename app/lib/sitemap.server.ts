// The sitemap: /sitemap.xml is an index that points to one file per section.
//   /pages.xml (home, Kundli matching, Lumi)  /calculators-en.xml (the calculators hub and every calculator)  /blogs.xml
// Only English addresses are listed. Hindi is switched off (lib/paths.ts): every /hi address redirects to English.
// Everything is read from the database / WordPress on request, so new pages appear by themselves. Result and admin
// pages are never listed. "lastmod" is only given where a real edit date is known.
import { fetchCalculator, fetchCalculatorList, loadMatchingList } from "./api.server";
import { HIDDEN_IDS } from "./catalog";
import { serverEnv } from "./env.server";
import { KUNDLI_GEN_PATH, KUNDLI_GEN_SLUG, kundliPage } from "./forms";
import { LUMI_PATH } from "./paths";
import { fetchPosts } from "./wordpress.server";
import type { CalculatorListItem } from "./types";

export const SECTIONS = ["pages", "calculators-en", "blogs"] as const;
export type Section = (typeof SECTIONS)[number];

type Url = {
  path: string;
  lastmod?: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
};

const day = (value?: string) => value?.slice(0, 10) || undefined;
const newest = (dates: (string | undefined)[]) => dates.filter(Boolean).sort().at(-1);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const listed = (c: CalculatorListItem) => !HIDDEN_IDS.has(c.calculatorId);

/** The Kundli matching pages (their own section of the site, not part of Calculators): the matching pages and the
 *  Kundli generator. They are listed in pages.xml. */
async function kundliMatching(): Promise<Url[]> {
  const [matching, kundli] = await Promise.all([loadMatchingList("en"), fetchCalculator(KUNDLI_GEN_SLUG, "en").catch(() => null)]);
  return [
    ...matching.map((c): Url => ({
      path: kundliPage(c.slug)!.path,
      lastmod: day(c.updatedAt),
      changefreq: "weekly",
      priority: c.slug === "kundli-matching" ? "0.9" : "0.8",
    })),
    ...(kundli?.formMode === "kundli" ? [{ path: KUNDLI_GEN_PATH, lastmod: day(kundli.updatedAt), changefreq: "weekly", priority: "0.9" } as Url] : []),
  ];
}

/** The calculators hub, the love calculator (a page of its own, not in the database) and every other English
 *  calculator. A path is listed once even if the database also returns it. */
async function calculators(): Promise<Url[]> {
  const list = await fetchCalculatorList("en");
  const urls: Url[] = list.filter(listed).map((c): Url => ({
    path: `/calculators/${c.slug}`,
    lastmod: day(c.updatedAt),
    changefreq: "weekly",
    priority: c.listing?.group === "popular" ? "0.9" : "0.7",
  }));
  // The hub lists the calculators, so it changed when the latest one did
  const fixed: Url[] = [
    { path: "/calculators", lastmod: newest(urls.map((u) => u.lastmod)), changefreq: "weekly", priority: "0.9" },
    { path: "/calculators/love-calculator", changefreq: "monthly", priority: "0.8" },
  ];
  const seen = new Set<string>();
  return [...fixed, ...urls].filter((u) => !seen.has(u.path) && seen.add(u.path));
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
    { path: "/blog", lastmod: latest, changefreq: "daily", priority: "0.7" },
    ...posts.map((p): Url => ({ path: `/blog/${p.slug}`, lastmod: day(p.modified), changefreq: "monthly", priority: "0.6" })),
  ];
}

const pages = (lastmod?: string, kundli: Url[] = []): Url[] => [
  // The home page lists the calculators, so it changed when the latest calculator did
  { path: "/", lastmod, changefreq: "daily", priority: "1.0" },
  ...kundli,
  { path: LUMI_PATH, changefreq: "monthly", priority: "0.6" },
  // The /tools/* pages are retired (410 Gone), so they are not listed
];

/** Home, Kundli matching and Lumi. If the calculators or Kundli matching cannot be read just now, the pages that do not
 *  depend on them are still listed (the home page only loses its date). */
async function pagesSection(): Promise<Url[]> {
  const [calc, kundli] = await Promise.all([calculators().catch(() => [] as Url[]), kundliMatching().catch(() => [] as Url[])]);
  return pages(newest([...calc, ...kundli].map((u) => u.lastmod)), kundli);
}

export function sectionUrls(section: Section): Promise<Url[]> | Url[] {
  if (section === "pages") return pagesSection();
  if (section === "blogs") return blogs();
  return calculators();
}

const xml = (body: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="/sitemap-style.xsl"?>\n${body}`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });

export function urlsetResponse(urls: Url[]) {
  const site = serverEnv.siteUrl;
  const rows = urls.map(
    (u) => `  <url><loc>${esc(site + u.path)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ""}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
  );
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>`);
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
