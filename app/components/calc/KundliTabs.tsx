// The Kundli matching pages as a centred row of tabs (like Vedaz). Each tab has its own pastel colour and the current one is raised; on a phone the row
// scrolls sideways. A tab shows only once its page is live (`available`); fewer than two tabs show nothing.
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { ALL_KUNDLI_PAGES, KUNDLI_GEN_SLUG } from "~/lib/forms";
import { useT } from "~/lib/i18n";
import { withLang } from "~/lib/lang";
import type { Lang } from "~/lib/types";
import { POPULAR_TILES } from "~/components/calc/Cards";

export function KundliTabs({ lang, current, available }: { lang: Lang; current: string; available?: string[] }) {
  const t = useT();
  const pages = ALL_KUNDLI_PAGES.filter((p) => p.slug === current || !available || available.includes(p.slug));
  const row = useRef<HTMLElement>(null);
  // On a phone, bring the current tab to the middle of the row
  useEffect(() => {
    const nav = row.current;
    const on = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && on) nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - on.clientWidth) / 2;
  }, [current]);
  if (pages.length < 2) return null;
  return (
    <nav ref={row} aria-label="Kundli" className="-mx-4 flex gap-2.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 [&::-webkit-scrollbar]:hidden">
      {pages.map((p) => {
        const on = p.slug === current;
        return (
          <Link
            key={p.slug}
            to={withLang(lang, p.path)}
            aria-current={on ? "page" : undefined}
            style={{ background: POPULAR_TILES[ALL_KUNDLI_PAGES.indexOf(p) % POPULAR_TILES.length], boxShadow: on ? "3px 3px 0 var(--p-shadow)" : undefined }}
            className={`shrink-0 whitespace-nowrap rounded-full border-[1.5px] border-[#1b1206]/70 px-5 py-2.5 text-sm font-bold text-[#1b1206] transition-transform ${on ? "-translate-x-px -translate-y-px" : "hover:-translate-y-0.5"}`}
          >
            {p.slug === KUNDLI_GEN_SLUG ? t("navFreeKundli") : p.label}
          </Link>
        );
      })}
    </nav>
  );
}
