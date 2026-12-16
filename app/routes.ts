import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";
import { HINDI_ENABLED } from "./lib/paths";

// Every public page exists in English (/...). While HINDI_ENABLED is true it also exists in Hindi (/hi/...): same file,
// separate route ids. While it is false, every /hi address is a 301 to the English page (see the end of this list).
const localized = (path: string, file: string, id: string) => [
  route(path, file, { id: `en-${id}` }),
  ...(HINDI_ENABLED ? [route(path ? `hi/${path}` : "hi", file, { id: `hi-${id}` })] : []),
];

export default [
  layout("routes/site-layout.tsx", [
    index("routes/home.tsx", { id: "en-home" }),
    ...(HINDI_ENABLED ? [route("hi", "routes/home.tsx", { id: "hi-home" })] : []),
    // Kundli matching is its own section (not part of Calculators): its calculator has the slug "kundli-matching"
    ...localized("kundli-matching", "routes/calculator.tsx", "kundli-matching"),
    ...localized("kundli-matching/result", "routes/result.tsx", "kundli-matching-result"),
    // The other five Kundli matching pages: /kundli-matching/matching-by-name, ... (see KUNDLI_PAGES)
    ...localized("kundli-matching/:page", "routes/calculator.tsx", "kundli-page"),
    ...localized("kundli-matching/:page/result", "routes/result.tsx", "kundli-page-result"),
    // Addresses from the doc (/calculators/kundli-matching/by-name ...) redirect to the pages above
    ...localized("calculators/kundli-matching/:sub", "routes/kundli-alias.tsx", "kundli-alias"),
    ...localized("kundli", "routes/kundli.tsx", "kundli"),
    ...localized("kundli/result", "routes/kundli-result.tsx", "kundli-result"),
    ...localized("calculators", "routes/calculators.tsx", "calculators"),
    ...localized("calculators/love-calculator", "routes/love-calculator.tsx", "love-calculator"),
    ...localized("calculators/:slug", "routes/calculator.tsx", "calculator"),
    ...localized("calculators/:slug/result", "routes/result.tsx", "result"),
    ...localized("tools/:tool", "routes/tool.tsx", "tool"),
    ...localized("blog", "routes/blog.tsx", "blog"),
    ...localized("blog/page/:page", "routes/blog.tsx", "blog-page"),
    ...localized("blogs", "routes/blogs-redirect.tsx", "blogs-redirect"),
    ...localized("blog/:slug", "routes/blog-post.tsx", "blog-post"),
    // Lumi chat (English only for now)
    route("ai-astrologer/lumi", "routes/lumi.tsx", { id: "en-lumi" }),
    // The old address, kept so existing links and search results still work (301 to the new one)
    route("lumi", "routes/lumi-redirect.tsx", { id: "en-lumi-old" }),
    // Website user sign-in (Google / Truecaller). Admin sign-in is /admin/login.
    route("login", "routes/login.tsx", { id: "en-login" }),
  ]),

  route("admin/login", "routes/admin/login.tsx"),
  layout("routes/admin/layout.tsx", [
    route("admin", "routes/admin/calculators.tsx"),
    route("admin/kundli-pages", "routes/admin/kundli-pages.tsx"),
    route("admin/kundli", "routes/admin/edit.tsx", { id: "admin-kundli-gen" }),
    route("admin/kundli-matching", "routes/admin/edit.tsx", { id: "admin-kundli" }),
    route("admin/kundli-matching/:page", "routes/admin/edit.tsx", { id: "admin-kundli-page" }),
    route("admin/calculators/new", "routes/admin/edit.tsx", { id: "admin-new" }),
    route("admin/calculators/:calculatorId", "routes/admin/edit.tsx", { id: "admin-edit" }),
  ]),

  // Sitemap index + one file per section (SECTIONS in lib/sitemap.server.ts)
  route("sitemap.xml", "routes/sitemap.ts"),
  ...["pages", "calculators-en", "blogs"].map((s) => route(`${s}.xml`, "routes/sitemap-section.ts", { id: `sitemap-${s}` })),
  route("robots.txt", "routes/robots.ts"),
  // Hindi is off: /hi and everything under it goes to the English page
  ...(HINDI_ENABLED ? [] : [route("hi", "routes/hindi-redirect.tsx", { id: "hi-off-root" }), route("hi/*", "routes/hindi-redirect.tsx", { id: "hi-off" })]),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
