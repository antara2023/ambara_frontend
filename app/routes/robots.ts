import { serverEnv } from "~/lib/env.server";
import { SECTIONS } from "~/lib/sitemap.server";

// robots.txt. Crawling is blocked for everyone until ALLOW_INDEXING=true (launch on ambara.io).
//
// After launch, modelled on Vedaz (named groups per kind of crawler) and kept tighter than Astrotalk's:
//  - A crawler that matches a named group IGNORES the "*" group, so every group repeats the same private-path rules
//    (they are built once below and added to each group).
//  - Result pages (/calculators/*/result, /kundli-matching/result, ...) are NOT blocked here on purpose: they carry a
//    "noindex" tag, and a crawler that is not allowed to fetch a page can never see that tag.
//  - Scripts, styles and images (/build, /assets) are NOT blocked: Google needs them to render the pages.
//  - Only what has no search value is blocked: the admin area, sign-in, and endless search-result URLs.
//  - Search engines and AI answer engines (ChatGPT search, Perplexity, Claude, Gemini, Apple) may crawl, so Ambara can be
//    found and cited. Crawlers that only collect training data or copy content are blocked.

const PRIVATE_RULES = [
  "Disallow: /admin",
  "Disallow: /login",
  // Blog search (?q=) and any ?search= link are endless near-duplicate lists; the blog pages themselves stay open
  "Disallow: /*?q=",
  "Disallow: /*&q=",
  "Disallow: /*?search=",
  "Disallow: /*&search=",
];

/** One group: its crawlers, then "Allow: /" and the private-path rules */
const group = (comment: string, agents: string[], rules: string[] = ["Allow: /", ...PRIVATE_RULES]) =>
  [`# ${comment}`, ...agents.map((a) => `User-agent: ${a}`), ...rules].join("\n");

function robotsText(opts: { allowIndexing: boolean; siteUrl: string }) {
  if (!opts.allowIndexing) return "User-agent: *\nDisallow: /\n";

  const sitemaps = [`${opts.siteUrl}/sitemap.xml`, ...SECTIONS.map((s) => `${opts.siteUrl}/${s}.xml`)].map((u) => `Sitemap: ${u}`);

  return (
    [
      "# Ambara robots.txt",
      sitemaps.join("\n"),
      group("Search engines", ["Googlebot", "Googlebot-Image", "GoogleOther", "AdsBot-Google", "Bingbot", "msnbot", "BingPreview", "Applebot", "DuckDuckBot", "YandexBot"]),
      // Not a crawler: a token that says whether Google may use pages for Gemini. It does not affect Search or AI Overviews.
      group("Google's Gemini training token (allowed)", ["Google-Extended", "Applebot-Extended"]),
      group("AI answer engines: allowed so Ambara can be found and cited", [
        "GPTBot",
        "ChatGPT-User",
        "OAI-SearchBot",
        "PerplexityBot",
        "Perplexity-User",
        "ClaudeBot",
        "Claude-SearchBot",
        "Claude-User",
        "anthropic-ai",
        "Claude-Web",
        "cohere-ai",
        "Amazonbot",
        "YouBot",
        "MistralAI-User",
      ]),
      group("SEO audit tools", ["SemrushBot", "AhrefsBot", "DotBot", "DataForSeoBot"]),
      // Link previews on WhatsApp, Facebook, X, LinkedIn, Telegram and Slack
      group("Social link previews", ["facebookexternalhit", "FacebookBot", "Twitterbot", "LinkedInBot", "WhatsApp", "TelegramBot", "Slackbot", "Pinterestbot"]),
      group("Archive", ["ia_archiver"]),
      group("Training-data collectors and content copiers: blocked", ["CCBot", "Bytespider", "Diffbot", "MJ12bot", "ImagesiftBot", "Omgilibot", "PetalBot"], ["Disallow: /"]),
      group("Everyone else", ["*"]),
    ].join("\n\n") + "\n"
  );
}

export function loader() {
  return new Response(robotsText({ allowIndexing: serverEnv.allowIndexing, siteUrl: serverEnv.siteUrl }), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
