import type { Route } from "./+types/sitemap-section";
import { SECTIONS, sectionUrls, urlsetResponse, type Section } from "~/lib/sitemap.server";

// One section sitemap, e.g. /calculators-en.xml (the section is the file name; see routes.ts)
export async function loader({ request }: Route.LoaderArgs) {
  const name = new URL(request.url).pathname.slice(1).replace(/\.xml$/, "") as Section;
  if (!SECTIONS.includes(name)) throw new Response("Not found", { status: 404 });
  return urlsetResponse(await sectionUrls(name));
}
