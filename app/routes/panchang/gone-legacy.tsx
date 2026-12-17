import { redirect } from "react-router";

export async function loader() {
  throw redirect("/panchang/today", 301);
}

export default function PanchangGoneLegacyRoute() {
  return null;
}
