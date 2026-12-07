import { indexResponse } from "~/lib/sitemap.server";

// /sitemap.xml: the index of the section sitemaps (see lib/sitemap.server.ts)
export function loader() {
  return indexResponse();
}
