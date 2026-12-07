import { redirect } from "react-router";
import type { Route } from "./+types/blog-redirect";

// The blog list used to be at /blog (it is in Google already); it is now /blogs
export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  throw redirect(url.pathname.replace(/\/blog\/?$/, "/blogs") + url.search, 301);
}
