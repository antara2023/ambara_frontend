// Addresses from the doc, e.g. /calculators/kundli-matching/by-name, go to the matching page on this site
// (/kundli-matching/matching-by-name). Any other address under /calculators/kundli-matching/ is a 404.
import { redirect } from "react-router";
import type { Route } from "./+types/kundli-alias";
import { KUNDLI_ALIASES } from "~/lib/docCatalog";
import { kundliPage } from "~/lib/forms";
import { langFromRequest, withLang } from "~/lib/lang";

export function loader({ request, params }: Route.LoaderArgs) {
  const target = kundliPage(KUNDLI_ALIASES[params.sub ?? ""]);
  if (!target) throw new Response("Not found", { status: 404 });
  throw redirect(withLang(langFromRequest(request), target.path));
}

export default function KundliAlias() {
  return null;
}
