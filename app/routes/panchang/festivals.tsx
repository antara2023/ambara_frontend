import { Link, useLoaderData, useNavigate } from "react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { Flame } from "lucide-react";
import { getIstDate, serverGetFestivalsByYear } from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { PanchangSidebarLinks } from "~/components/panchang/PanchangSidebarLinks";

export async function loader({ params }: LoaderFunctionArgs) {
  const istNow = getIstDate(0);
  const year = Number(params.year) || istNow.getFullYear();
  const data = await serverGetFestivalsByYear(year);
  const months = Array.isArray((data as any)?.months)
    ? (data as any).months
    : data?.groupedByMonth
      ? Object.entries(data.groupedByMonth).map(([month, festivals]) => ({ month, festivals }))
      : [];
  return {
    year,
    months,
  };
}

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const env = envFromMatches(matches);
  const year = data?.year || new Date().getFullYear();
  return seo({
    env,
    lang: "en",
    title: `Hindu Festivals Calendar ${year} — Dates, Ekadashi & Vrat List | Ambara`,
    description: `Complete month-by-month Hindu Festivals calendar for ${year}: Diwali, Holi, Navratri, Maha Shivaratri, Janmashtami, Ganesh Chaturthi, and Ekadashi dates.`,
    canonicalPath: `/panchang/festivals/${year}`,
  });
};

export default function FestivalsRoute() {
  const { year, months } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-medium text-haze">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>›</span>
        <Link to="/panchang" className="hover:text-gold">Panchang</Link>
        <span>›</span>
        <span className="font-semibold text-star">Festivals {year}</span>
      </nav>

      <header className="panel mb-6 flex flex-wrap items-center justify-between gap-4 p-6 sm:p-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
            <Flame className="h-3.5 w-3.5" /> Sacred Vrat &amp; Festivals
          </span>
          <h1 className="mt-2.5 font-display text-2xl font-extrabold text-star sm:text-3xl">
            Hindu Festivals Calendar {year}
          </h1>
          <p className="mt-1.5 text-sm text-mist">
            Major Hindu festivals, Ekadashi, Purnima, and seasonal observances for {year}.
          </p>
        </div>
        <select
          aria-label="Festival Year"
          value={year}
          onChange={(e) => navigate(`/panchang/festivals/${e.target.value}`)}
          className="rounded-xl border-2 border-fg bg-ink/70 px-4 py-2 text-sm font-bold text-star"
        >
          {[2026, 2027].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {months.map((m: any) => (
            <section key={m.month} className="panel p-5 sm:p-6">
              <h2 className="mb-3.5 font-display text-lg font-extrabold text-gold">{m.month}</h2>
              <div className="space-y-2.5">
                {(m.festivals || []).map((f: any, idx: number) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-fg/15 bg-ink/45 p-4 transition hover:border-gold/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-star">{f.name}</span>
                        {f.tithi && (
                          <span className="rounded-full border border-fg/15 bg-ink/60 px-2 py-0.5 text-[10px] font-bold text-mist">
                            {f.tithi}
                          </span>
                        )}
                      </div>
                      {f.description && (
                        <p className="mt-1 text-xs leading-relaxed text-mist">{f.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full border border-gold/30 bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
                      {f.isoDate
                        ? new Date(f.isoDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                        : f.date || ""}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="lg:col-span-4">
          <PanchangSidebarLinks />
        </div>
      </div>
    </main>
  );
}
