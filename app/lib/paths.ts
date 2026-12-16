// Addresses and switches that more than one file needs (no imports here, so routes.ts can use it too).
// The Lumi (AI astrologer) page lives at /ai-astrologer/lumi; the old /lumi address still works and redirects there
// (routes/lumi-redirect.tsx). routes.ts has its own copy of that route, so keep it in step with this value.
export const LUMI_PATH = "/ai-astrologer/lumi";

// Hindi is switched off: there are no /hi pages. Every /hi address answers with a 301 to the English page
// (routes/hindi-redirect.tsx), the sitemap lists English only and no Hindi alternate link is written.
// To bring Hindi back, set this to true (routes.ts, lib/seo.ts), and un-comment the language switch in
// components/layout/Header.tsx. The Hindi pages were never in the sitemap.
export const HINDI_ENABLED: boolean = false;
