import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import { Icon } from "~/components/ui/Icon";
import { cardTitle, examLabel, examKey, type IconName } from "~/lib/catalog";
import type { HubItem } from "~/lib/docCatalog";
import { withLang } from "~/lib/lang";
import type { ToolDef } from "~/lib/tools";
import type { CalculatorListItem, Lang } from "~/lib/types";

/** Pastel tile colour from a calculator's hue (the "pop" design: dark text on pastel, both themes). */
const tileOf = (hue: number) => `hsl(${hue} 85% 84%)`;

function Badge({ icon, hue }: { icon: IconName; hue: number }) {
  return (
    <span aria-hidden className="pop-glyph" style={{ width: 42, height: 42, background: tileOf(hue) }}>
      <Icon name={icon} size={19} strokeWidth={2.2} />
    </span>
  );
}

/** Same pastel colours as the home page's Most popular cards */
export const POPULAR_TILES = ["#ffe08a", "#d9ccff", "#bfe0ff", "#ffc9dc", "#c8f0d8", "#ffd9b8"];

export function CalculatorCard({ item, lang, icon, hue, tile }: { item: CalculatorListItem; lang: Lang; icon: IconName; hue: number; tile?: number }) {
  const description = item.listing?.shortDescription || item.hero?.subtitle || "";
  // With `tile`, the card looks like the home page's popular cards: coloured, icon beside the title
  if (tile !== undefined) {
    return (
      <Link to={withLang(lang, `/calculators/${item.slug}`)} className="pop-card pop-card-big group h-full" style={{ background: POPULAR_TILES[tile % POPULAR_TILES.length] }}>
        <span className="flex items-center gap-3.5">
          <span aria-hidden className="pop-glyph" style={{ width: 48, height: 48, background: "#ffffff" }}>
            <Icon name={icon} size={21} strokeWidth={2.2} />
          </span>
          <span className="min-w-0 flex-1 text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">{cardTitle(item)}</span>
          <ArrowUpRight size={22} aria-hidden className="shrink-0 self-start" />
        </span>
        {description && <span className="line-clamp-3 text-sm font-medium leading-snug opacity-85 sm:text-base">{description}</span>}
      </Link>
    );
  }
  return (
    <Link to={withLang(lang, `/calculators/${item.slug}`)} className="pop-card pop-card-small group h-full" style={{ "--tile": tileOf(hue) } as React.CSSProperties}>
      <span className="flex items-start justify-between gap-3">
        <Badge icon={icon} hue={hue} />
        <ArrowUpRight size={18} aria-hidden className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
      <span className="text-lg font-extrabold leading-tight tracking-tight">{cardTitle(item)}</span>
      {description && <span className="line-clamp-3 text-[0.95rem] font-medium leading-snug text-mist">{description}</span>}
    </Link>
  );
}

/** A calculator card in its category's colours: tint as background, main colour for icon, title and border. */
export function ColorCard({ item, lang, big }: { item: HubItem; lang: Lang; big?: boolean }) {
  return (
    <Link to={withLang(lang, item.path)} className={`cat-card group h-full ${big ? "cat-card-big" : ""}`} style={{ "--cat": item.color, "--tint": item.tint } as React.CSSProperties}>
      <span className="flex items-center gap-3">
        <span aria-hidden className="cat-icon">
          <Icon name={item.icon} size={big ? 22 : 19} strokeWidth={2.2} />
        </span>
        <span className="cat-title min-w-0 flex-1">{item.title}</span>
        <ArrowUpRight size={20} aria-hidden className="shrink-0 self-start transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
      {item.description && <span className="cat-desc line-clamp-2">{item.description}</span>}
    </Link>
  );
}

export function ToolCard({ tool, lang }: { tool: ToolDef; lang: Lang }) {
  return (
    <Link to={withLang(lang, `/tools/${tool.slug}`)} className="pop-card pop-card-small group h-full" style={{ "--tile": tileOf(tool.hue) } as React.CSSProperties}>
      <span className="flex items-center justify-between gap-3">
        <Badge icon={tool.icon} hue={tool.hue} />
        <span className="pop-mono rounded-full border-[1.5px] border-current px-2.5 py-0.5 !text-[0.7rem]">{tool.tag[lang]}</span>
      </span>
      <span className="text-lg font-extrabold leading-tight tracking-tight">{tool.title[lang]}</span>
      <span className="flex-1 text-[0.95rem] font-medium leading-snug text-mist">{tool.description[lang]}</span>
      <span className="inline-flex items-center gap-1 text-sm font-extrabold">
        {tool.cta[lang]} <ArrowUpRight size={15} aria-hidden className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export function ExamChip({ item, lang, hue }: { item: CalculatorListItem; lang: Lang; hue: number }) {
  return (
    <Link to={withLang(lang, `/calculators/${item.slug}`)} className="pop-chip">
      <span className="pop-dot" style={{ background: tileOf(hue) }} />
      {examLabel(examKey(item))}
    </Link>
  );
}
