import { Link } from "react-router";
import { ChevronRight, Home } from "lucide-react";
import { useT } from "~/lib/i18n";
import { useLang, withLang } from "~/lib/lang";

export type Crumb = { label: string; to?: string };

/**
 * One breadcrumb for every page: Home icon > ...parents > current page.
 * Pass the trail after Home; the last item is the current page (no link). `to` paths are
 * language-neutral ("/calculators"), the language prefix is added here.
 */
export function Breadcrumb({ items, className = "" }: { items: Crumb[]; className?: string }) {
  const t = useT();
  const lang = useLang();
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-haze">
        <li className="flex items-center">
          <Link to={withLang(lang, "/")} title={t("navHome")} className="flex items-center hover:text-star">
            <Home size={15} aria-hidden />
            <span className="sr-only">{t("navHome")}</span>
          </Link>
        </li>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${item.label}`} className="flex min-w-0 items-center gap-1">
              <ChevronRight size={14} className="shrink-0" aria-hidden />
              {last || !item.to ? (
                <span className="max-w-[16rem] truncate text-mist sm:max-w-md" aria-current={last ? "page" : undefined}>
                  {item.label}
                </span>
              ) : (
                <Link to={withLang(lang, item.to)} className="whitespace-nowrap hover:text-star">
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
