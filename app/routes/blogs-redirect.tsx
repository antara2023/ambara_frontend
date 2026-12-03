import { redirect } from "react-router";
import type { Route } from "./+types/blogs-redirect";
import { langFromRequest, withLang } from "~/lib/lang";

export function loader({ request }: Route.LoaderArgs) {
  const lang = langFromRequest(request);
  const url = new URL(request.url);
  return redirect(`${withLang(lang, "/blog")}${url.search}`, 301);
}
