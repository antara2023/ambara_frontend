import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronRight, MapPin } from "lucide-react";
import { getLocationSuggestions } from "~/apis/Panchang";
import { POPULAR_CITIES, formatIsoDate, getIstDate } from "~/utils/panchangShared";
import { PanchangSidebarLinks } from "./PanchangSidebarLinks";

export function MuhuratSubpageView({
  title,
  subtitle,
  breadcrumbLabel,
  basePath,
  citySlug,
  cityLabel,
  isoDate,
  dateDisplay,
  apiUrl,
  children,
}: {
  title: string;
  subtitle: string;
  breadcrumbLabel: string;
  basePath: string;
  citySlug: string;
  cityLabel: string;
  isoDate: string;
  dateDisplay: string;
  apiUrl: string;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const [cityQuery, setCityQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Array<{ label: string; lat: number; lon: number }>>([]);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      getLocationSuggestions(q, apiUrl).then((res) => setSuggestions(res || []));
    }, 250);
    return () => clearTimeout(t);
  }, [cityQuery, apiUrl]);

  const [selectedYear, selectedMonth, selectedDay] = isoDate.split("-");

  const goTo = (nextCity: string, nextIso: string) => {
    navigate(`${basePath}?city=${encodeURIComponent(nextCity)}&date=${encodeURIComponent(nextIso)}`);
  };

  const yesterdayIso = formatIsoDate(getIstDate(-1));
  const todayIso = formatIsoDate(getIstDate(0));
  const tomorrowIso = formatIsoDate(getIstDate(1));

  return (
    <div className="pb-16">
      <section className="border-b border-fg/10 bg-gradient-to-b from-night/80 to-ink py-6 sm:py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="panel p-5 sm:p-7">
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-haze sm:text-sm">
              <Link to="/" className="hover:text-star">Home</Link>
              <ChevronRight size={14} />
              <Link to="/panchang" className="hover:text-star">Panchang</Link>
              <ChevronRight size={14} />
              <span className="font-semibold text-gold" aria-current="page">{breadcrumbLabel}</span>
            </nav>

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-star sm:text-4xl">{title}</h1>
                <p className="mt-1.5 text-sm text-mist">{subtitle} · {cityLabel} · {dateDisplay}</p>
              </div>
              <Link
                to="/panchang/today"
                className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-4 py-2 text-xs font-bold text-gold hover:bg-gold/25"
              >
                <span>Today&apos;s Full Panchang</span>
                <ChevronRight size={14} />
              </Link>
            </div>

            {/* City & Change Date Controls */}
            <div className="mt-6 grid gap-4 border-t border-fg/10 pt-5 md:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-haze">City</label>
                <div className="relative mt-2">
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder={`Current: ${cityLabel} — search city...`}
                    className="field w-full text-sm"
                  />
                  {suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-xl border border-fg/15 bg-night p-1.5 shadow-lg">
                      {suggestions.map((s) => (
                        <button
                          key={s.label}
                          type="button"
                          onClick={() => {
                            const slug = s.label.split(",")[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
                            setCityQuery("");
                            setSuggestions([]);
                            goTo(slug, isoDate);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs text-mist hover:bg-fg/10 hover:text-star"
                        >
                          <MapPin size={12} className="text-gold" />
                          <span>{s.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {POPULAR_CITIES.slice(0, 6).map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => goTo(c.slug, isoDate)}
                      className={`rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold transition ${
                        c.slug === citySlug
                          ? "border-gold bg-gold text-on-gold"
                          : "border-fg/15 bg-ink/40 text-mist hover:border-gold/40 hover:text-star"
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="muhurat-date-picker" className="block text-xs font-bold uppercase tracking-wider text-haze">
                  Change Date
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    id="muhurat-date-picker"
                    type="date"
                    value={`${selectedYear}-${selectedMonth}-${selectedDay}`}
                    onChange={(e) => {
                      if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                        goTo(citySlug, e.target.value);
                      }
                    }}
                    className="field text-sm"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "Yesterday", iso: yesterdayIso },
                      { label: "Today", iso: todayIso },
                      { label: "Tomorrow", iso: tomorrowIso },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => goTo(citySlug, btn.iso)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          isoDate === btn.iso
                            ? "border-aurora bg-aurora/20 text-star"
                            : "border-fg/15 bg-ink/40 text-mist hover:border-aurora/40 hover:text-star"
                        }`}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">{children}</div>
          <div className="lg:col-span-4">
            <PanchangSidebarLinks />
          </div>
        </div>
      </main>
    </div>
  );
}
