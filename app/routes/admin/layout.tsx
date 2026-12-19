import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Calculator, ChevronDown, ExternalLink, FileText, FolderTree, HeartHandshake, LogOut } from "lucide-react";
import { useAppDispatch, useAppSelector } from "~/store";
import { loggedOut } from "~/store/authSlice";
import { LogoMark } from "~/components/layout/Logo";
import { ALL_KUNDLI_PAGES } from "~/lib/forms";
import { useAdminListQuery } from "~/store/api";

export const meta = () => [{ title: "Admin | Ambara" }, { name: "robots", content: "noindex, nofollow" }];

/** Admin frame. The sign-in token lives in this browser only; without it the visitor is sent to the sign-in page. */
export default function AdminLayout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { token, admin, hydrated } = useAppSelector((s) => s.auth);
  const { pathname } = useLocation();
  const onKundli = pathname.startsWith("/admin/kundli");
  // The side bar lists what is in the database (English versions), so anything added shows up here by itself
  const { data: calcs = [] } = useAdminListQuery({ lang: "en" }, { skip: !token });
  const { data: matchingDocs = [] } = useAdminListQuery({ lang: "en", kind: "matching" }, { skip: !token });
  const { data: kundliGenDocs = [] } = useAdminListQuery({ lang: "en", kind: "kundli" }, { skip: !token });
  const kundliDocs = [...kundliGenDocs, ...matchingDocs];
  const kundliCreated = ALL_KUNDLI_PAGES.filter((p) => kundliDocs.some((c) => c.calculatorId === p.slug)).length;
  const [open, setOpen] = useState<{ calc?: boolean; kundli?: boolean }>({});
  const calcOpen = open.calc ?? !onKundli;
  const kundliOpen = open.kundli ?? onKundli;

  useEffect(() => {
    if (hydrated && !token) navigate("/admin/login", { replace: true });
  }, [hydrated, token, navigate]);

  if (!hydrated || !token) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="skeleton h-10 w-40" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-fg/[0.07] bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-[120rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/admin" className="flex items-center gap-2.5 font-display text-lg font-semibold text-star">
            <LogoMark size={26} /> Ambara <span className="rounded-md bg-gold/15 px-2 py-0.5 font-sans text-xs font-bold text-gold">Admin</span>
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <a href="/" target="_blank" rel="noreferrer" className="btn-ghost !px-3 !py-1.5 text-xs">
              Site <ExternalLink size={13} />
            </a>
            <span className="hidden text-haze sm:inline">{admin?.email}</span>
            <button onClick={() => dispatch(loggedOut())} className="btn-ghost !px-3 !py-1.5 text-xs">
              <LogOut size={14} /> Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[120rem] flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row lg:px-8">
        {/* Side bar: Kundli matching and the calculators are managed separately */}
        <nav aria-label="Admin sections" className="flex shrink-0 gap-2 overflow-x-auto md:sticky md:top-20 md:w-60 md:flex-col md:gap-1 md:self-start md:overflow-visible">
          {/* Calculators: a dropdown with every calculator in the database */}
          <div className="flex items-center gap-2 md:flex-col md:items-stretch md:gap-0.5">
            <div className={`flex shrink-0 items-center rounded-xl ${!onKundli ? "bg-gold/15 text-gold" : "text-mist hover:bg-fg/[0.05] hover:text-star"}`}>
              <NavLink to="/admin" end className="flex flex-1 items-center gap-2.5 whitespace-nowrap px-4 py-2.5 text-sm font-semibold">
                <Calculator size={17} /> Calculators <span className="text-xs font-normal opacity-70">{calcs.length}</span>
              </NavLink>
              <button type="button" onClick={() => setOpen((o) => ({ ...o, calc: !calcOpen }))} aria-expanded={calcOpen} aria-label="Show calculators" className="grid h-9 w-9 shrink-0 place-items-center">
                <ChevronDown size={16} className={`transition-transform ${calcOpen ? "rotate-180" : ""}`} />
              </button>
            </div>
            {calcOpen && (
              <div className="flex gap-1 md:max-h-72 md:flex-col md:overflow-y-auto">
                {calcs.map((c) => {
                  const to = `/admin/calculators/${encodeURIComponent(c.calculatorId)}`;
                  return (
                    <NavLink key={c._id} to={to} title={c.slug} className={({ isActive }) => `shrink-0 truncate whitespace-nowrap rounded-lg px-4 py-1.5 text-sm transition-colors md:ml-6 ${isActive ? "bg-gold/15 font-semibold text-gold" : "text-mist hover:bg-fg/[0.05] hover:text-star"}`}>
                      {c.hero?.h1?.split(/[:|–—]\s/)[0] || c.name}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>

          {/* Kundli Matching: a dropdown with the Kundli pages that exist; the ones not created yet can be added from here */}
          <div className="flex items-center gap-2 md:flex-col md:items-stretch md:gap-0.5 md:pt-1">
            <div className={`flex shrink-0 items-center rounded-xl ${onKundli ? "bg-gold/15 text-gold" : "text-mist hover:bg-fg/[0.05] hover:text-star"}`}>
              <NavLink to="/admin/kundli-pages" end className="flex flex-1 items-center gap-2.5 whitespace-nowrap px-4 py-2.5 text-sm font-semibold">
                <HeartHandshake size={17} /> Kundli <span className="text-xs font-normal opacity-70">{kundliCreated}</span>
              </NavLink>
              <button type="button" onClick={() => setOpen((o) => ({ ...o, kundli: !kundliOpen }))} aria-expanded={kundliOpen} aria-label="Show Kundli pages" className="grid h-9 w-9 shrink-0 place-items-center">
                <ChevronDown size={16} className={`transition-transform ${kundliOpen ? "rotate-180" : ""}`} />
              </button>
            </div>
            {kundliOpen && (
              <div className="flex gap-1 md:flex-col">
                {ALL_KUNDLI_PAGES.map((pg) => {
                  const exists = kundliDocs.some((c) => c.calculatorId === pg.slug);
                  return (
                    <NavLink key={pg.slug} to={pg.admin} end className={({ isActive }) => `shrink-0 truncate whitespace-nowrap rounded-lg px-4 py-1.5 text-sm transition-colors md:ml-6 ${isActive ? "bg-gold/15 font-semibold text-gold" : exists ? "text-mist hover:bg-fg/[0.05] hover:text-star" : "text-haze hover:bg-fg/[0.05] hover:text-star"}`}>
                      {exists ? "" : "+ "}
                      {pg.label}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-2 space-y-1 border-t border-fg/10 pt-2">
            <NavLink
              to="/admin/astro-categories"
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? "bg-gold/15 text-gold" : "text-mist hover:bg-fg/[0.05] hover:text-star"
                }`
              }
            >
              <FolderTree size={17} /> Astro Categories
            </NavLink>
            <NavLink
              to="/admin/astro-content"
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? "bg-gold/15 text-gold" : "text-mist hover:bg-fg/[0.05] hover:text-star"
                }`
              }
            >
              <FileText size={17} /> Astro Content
            </NavLink>
          </div>
        </nav>
        <main className="min-w-0 flex-1 pb-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
