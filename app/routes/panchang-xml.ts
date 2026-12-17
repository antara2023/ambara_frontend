import { serverEnv } from "~/lib/env.server";
import { MONTH_SLUGS, POPULAR_CITIES, getIstDate } from "~/lib/panchang.server";

export async function loader() {
  const baseUrl = (serverEnv.siteUrl || "https://ambara.io").replace(/\/+$/, "");
  const istNow = getIstDate(0);
  const year = istNow.getFullYear();

  const urls: string[] = [
    `${baseUrl}/panchang`,
    `${baseUrl}/panchang/today`,
    `${baseUrl}/panchang/rahu-kaal`,
    `${baseUrl}/panchang/choghadiya`,
    `${baseUrl}/panchang/hora`,
    `${baseUrl}/panchang/abhijit-muhurat`,
    `${baseUrl}/panchang/monthly`,
    `${baseUrl}/panchang/festivals`,
    `${baseUrl}/panchang/festivals/${year}`,
  ];

  // Add monthly Panchang city pages (never daily /panchang/{city}/{date} URLs)
  for (const city of POPULAR_CITIES.slice(0, 6)) {
    for (const month of MONTH_SLUGS) {
      urls.push(`${baseUrl}/panchang/monthly/${year}/${month}/${city.slug}`);
    }
  }

  const todayIso = istNow.toISOString().split("T")[0];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (loc) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
