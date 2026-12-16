import { redirect } from "react-router";
import type { Route } from "./+types/hindi-redirect";

// Hindi is switched off (HINDI_ENABLED in lib/paths.ts): /hi and everything under it is a permanent redirect to the
// same English address, keeping the query. Old Hindi links and search results land on the English page.
export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const english = url.pathname.replace(/^\/hi(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  return redirect(`${english}${url.search}`, 301);
}
