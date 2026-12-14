import { ALL_EN_PERIODS, EN_ZODIACS } from "~/constants/hindiZodiac";
import { serverEnv } from "~/lib/env.server";
import { fetchHoroscopeSettings } from "~/lib/horoscope.server";

export async function loader() {
  const site = serverEnv.siteUrl;
  const settings = await fetchHoroscopeSettings();
  const show2027 = settings?.showYearly2027 ?? true;
  const periods = ALL_EN_PERIODS.filter((p) => (p === "horoscope-2027" ? show2027 : true));

  const urls: string[] = [];
  for (const p of periods) {
    const enHub = `${site}/horoscope/${p}`;
    urls.push(
      `  <url>\n    <loc>${enHub}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    );
    for (const z of EN_ZODIACS) {
      const enSpoke = `${site}/horoscope/${p}/${z}`;
      urls.push(
        `  <url>\n    <loc>${enSpoke}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.7</priority>\n  </url>`,
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
