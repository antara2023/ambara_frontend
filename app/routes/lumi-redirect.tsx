import { redirect } from "react-router";
import type { Route } from "./+types/lumi-redirect";
import { LUMI_PATH } from "~/lib/paths";

// The old /lumi address: a permanent redirect to the new one, keeping the query (for example ?q=...)
export function loader({ request }: Route.LoaderArgs) {
  return redirect(`${LUMI_PATH}${new URL(request.url).search}`, 301);
}
