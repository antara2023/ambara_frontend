import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

// Every public page exists in English (/...) and Hindi (/hi/...). Same file, separate route ids.
const localized = (path: string, file: string, id: string) => [
  route(path, file, { id: `en-${id}` }),
  route(path ? `hi/${path}` : "hi", file, { id: `hi-${id}` }),
];

export default [
  layout("routes/site-layout.tsx", [
    index("routes/home.tsx", { id: "en-home" }),
    route("hi", "routes/home.tsx", { id: "hi-home" }),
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
    ...localized("blog/category/:categorySlug", "routes/blog.tsx", "blog-category"),
    ...localized("blog/category/:categorySlug/page/:page", "routes/blog.tsx", "blog-category-page"),
    ...localized("blogs", "routes/blogs-redirect.tsx", "blogs-redirect"),
    route("blog/*", "routes/cms-catchall.tsx", { id: "en-blog-cms" }),
    // Horoscope (English only: /horoscope/*)
    route("horoscope/:type", "routes/horoscope-hub.tsx", { id: "en-horoscope-hub" }),
    route("horoscope/:type/:zodiac", "routes/horoscope-spoke.tsx", { id: "en-horoscope-spoke" }),
    // Panchang (English only: /panchang/*)
    route("panchang", "routes/panchang/overview.tsx", { id: "en-panchang" }),
    route("panchang/today", "routes/panchang/today.tsx", { id: "en-panchang-today" }),
    route("panchang/today/:city/:date", "routes/panchang/today.tsx", { id: "en-panchang-today-city-date" }),
    route("panchang/rahu-kaal", "routes/panchang/rahu-kaal.tsx", { id: "en-panchang-rahu-kaal" }),
    route("panchang/choghadiya", "routes/panchang/choghadiya.tsx", { id: "en-panchang-choghadiya" }),
    route("panchang/hora", "routes/panchang/hora.tsx", { id: "en-panchang-hora" }),
    route("panchang/abhijit-muhurat", "routes/panchang/abhijit-muhurat.tsx", { id: "en-panchang-abhijit-muhurat" }),
    route("panchang/monthly", "routes/panchang/monthly.tsx", { id: "en-panchang-monthly" }),
    route("panchang/monthly/:year/:month/:city", "routes/panchang/monthly.tsx", { id: "en-panchang-monthly-detail" }),
    route("panchang/festivals", "routes/panchang/festivals.tsx", { id: "en-panchang-festivals" }),
    route("panchang/festivals/:year", "routes/panchang/festivals.tsx", { id: "en-panchang-festivals-year" }),
    route("panchang/panchang-today", "routes/panchang/panchang-today-legacy.tsx", { id: "en-panchang-today-legacy" }),
    route("panchang/panchang-today/*", "routes/panchang/panchang-today-legacy.tsx", { id: "en-panchang-today-legacy-splat" }),
    route("panchang/:city", "routes/panchang/gone-legacy.tsx", { id: "en-panchang-gone-city" }),
    route("panchang/:city/:date", "routes/panchang/gone-legacy.tsx", { id: "en-panchang-gone-city-date" }),
    // Lumi chat (English only for now)
    route("lumi", "routes/lumi.tsx", { id: "en-lumi" }),
    // Website user sign-in (Google / Truecaller). Admin sign-in is /admin/login.
    route("login", "routes/login.tsx", { id: "en-login" }),
    // Public Astro Categories & Astro Content catch-all CMS route
    route("*", "routes/cms-catchall.tsx"),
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
    route("admin/astro-categories", "routes/admin/astro-categories.tsx"),
    route("admin/astro-content", "routes/admin/astro-content.tsx"),
    route("admin/astro-content/edit/*", "routes/admin/astro-content-edit.tsx"),
  ]),

  // Sitemap index + one file per section (SECTIONS in lib/sitemap.server.ts)
  route("sitemap.xml", "routes/sitemap.ts"),
  route("horoscope.xml", "routes/horoscope-xml.ts"),
  route("panchang.xml", "routes/panchang-xml.ts"),
  ...["pages", "calculators-en", "blogs"].map((s) => route(`${s}.xml`, "routes/sitemap-section.ts", { id: `sitemap-${s}` })),
  route("robots.txt", "routes/robots.ts"),
] satisfies RouteConfig;
