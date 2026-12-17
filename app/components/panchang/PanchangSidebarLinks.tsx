import { Link, useLocation } from "react-router";
import { Calendar, Clock, Compass, Flame, LayoutGrid, Moon, Sparkles, Sun } from "lucide-react";

const PANCHANG_NAV_LINKS = [
  { label: "Panchang Overview", to: "/panchang", icon: LayoutGrid },
  { label: "Today Panchang", to: "/panchang/today", icon: Sun },
  { label: "Monthly Panchang", to: "/panchang/monthly", icon: Calendar },
  { label: "Rahu Kaal", to: "/panchang/rahu-kaal", icon: Moon },
  { label: "Choghadiya", to: "/panchang/choghadiya", icon: Compass },
  { label: "Hora", to: "/panchang/hora", icon: Clock },
  { label: "Abhijit Muhurat", to: "/panchang/abhijit-muhurat", icon: Sparkles },
  { label: "Festivals", to: "/panchang/festivals", icon: Flame },
] as const;

export function PanchangSidebarLinks() {
  const { pathname } = useLocation();

  return (
    <aside className="panel p-4 sm:p-5">
      <p className="text-xs font-extrabold uppercase tracking-wider text-haze">Panchang &amp; Muhurat</p>
      <nav aria-label="Panchang navigation" className="mt-3 flex flex-col gap-2">
        {PANCHANG_NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === "/panchang"
              ? pathname === "/panchang"
              : pathname === item.to || pathname.startsWith(`${item.to}/`);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${
                isActive
                  ? "border-gold bg-gold text-on-gold shadow-sm"
                  : "border-fg/10 bg-ink/40 text-mist hover:border-gold/40 hover:text-star"
              }`}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
