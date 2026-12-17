import { Link, useLoaderData } from "react-router";
import type { MetaFunction } from "react-router";
import { ArrowRight, Calendar, Clock, Compass, Flame, Moon, Sparkles, Sun, Sunset } from "lucide-react";
import {
  formatDdMmYyyy,
  getIstDate,
  serverGetDailyPanchang,
  serverGetUpcomingFestivals,
} from "~/lib/panchang.server";
import { envFromMatches, seo } from "~/lib/seo";
import { PanchangSidebarLinks } from "~/components/panchang/PanchangSidebarLinks";

export async function loader() {
  const istNow = getIstDate(0);
  const ddMmYyyy = formatDdMmYyyy(istNow);
  const dateDisplay = istNow.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [dailyData, upcoming] = await Promise.all([
    serverGetDailyPanchang({ date: ddMmYyyy, lat: 28.6139, lon: 77.209, tz: 5.5 }),
    serverGetUpcomingFestivals(),
  ]);

  return {
    dailyData,
    dateDisplay,
    upcomingFestivals: Array.isArray(upcoming) ? upcoming.slice(0, 6) : [],
  };
}

export const meta: MetaFunction<typeof loader> = ({ matches }) => {
  const env = envFromMatches(matches);
  return seo({
    env,
    lang: "en",
    title: "Vedic Panchang Today — Tithi, Nakshatra, Rahu Kaal & Muhurat | Ambara",
    description:
      "Check accurate Vedic Panchang today: Tithi, Nakshatra, Yoga, Karana, Sunrise, Sunset, Rahu Kaal, Choghadiya, Hora, Abhijit Muhurat, Monthly Calendar & Hindu Festivals.",
    canonicalPath: "/panchang",
  });
};

export default function PanchangOverviewRoute() {
  const { dailyData, dateDisplay, upcomingFestivals } = useLoaderData<typeof loader>();
  const r = dailyData?.response || dailyData || {};
  const adv = r?.advanced_details || {};
  const abhijit =
    adv?.abhijit_muhurta?.start && adv?.abhijit_muhurta?.end
      ? `${adv.abhijit_muhurta.start} – ${adv.abhijit_muhurta.end}`
      : "—";

  const cards = [
    {
      title: "Today's Panchang",
      desc: "Full Tithi, Nakshatra, Yoga, Karana, Sunrise, Sunset, Lagna chart, and city-wise timings.",
      to: "/panchang/today",
      badge: "Live",
      badgeCls: "border-lagoon/30 bg-lagoon/15 text-lagoon",
      iconCls: "bg-gold/15 text-gold border-gold/30",
      icon: Sun,
    },
    {
      title: "Rahu Kaal",
      desc: "Daily Rahu Kaal, Yamaganda, and Gulika Kaal windows to plan auspicious tasks safely.",
      to: "/panchang/rahu-kaal",
      badge: "Caution Window",
      badgeCls: "border-rose/30 bg-rose/15 text-rose",
      iconCls: "bg-rose/15 text-rose border-rose/30",
      icon: Clock,
    },
    {
      title: "Choghadiya",
      desc: "16 day & night Choghadiya muhurats (Amrit, Shubh, Labh, Char, Rog, Kaal, Udveg).",
      to: "/panchang/choghadiya",
      badge: "8 Day + 8 Night",
      badgeCls: "border-gold/30 bg-gold/15 text-gold",
      iconCls: "bg-lagoon/15 text-lagoon border-lagoon/30",
      icon: Compass,
    },
    {
      title: "Hora Muhurat",
      desc: "24 planetary Hora slots ruled by Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn.",
      to: "/panchang/hora",
      badge: "24 Planetary Hours",
      badgeCls: "border-fg/15 bg-ink/50 text-mist",
      iconCls: "bg-gold/15 text-gold border-gold/30",
      icon: Moon,
    },
    {
      title: "Abhijit Muhurat",
      desc: "Midday Abhijit Muhurat along with Brahma Muhurat and Vijaya Muhurat timings.",
      to: "/panchang/abhijit-muhurat",
      badge: "Auspicious",
      badgeCls: "border-lagoon/30 bg-lagoon/15 text-lagoon",
      iconCls: "bg-lagoon/15 text-lagoon border-lagoon/30",
      icon: Sparkles,
    },
    {
      title: "Monthly Panchang",
      desc: "Browse month-by-month Hindu calendar with Tithi, Nakshatra, Ekadashi, and festivals.",
      to: "/panchang/monthly",
      badge: "Calendar",
      badgeCls: "border-fg/15 bg-ink/50 text-mist",
      iconCls: "bg-ember/15 text-ember border-ember/30",
      icon: Calendar,
    },
  ];

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-medium text-haze">
        <Link to="/" className="hover:text-gold">Home</Link>
        <span>›</span>
        <span className="font-semibold text-star">Panchang</span>
      </nav>

      <header className="panel relative mb-8 overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/15 blur-3xl"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gold">
              <Sun className="h-3.5 w-3.5" />
              Vedic Hindu Calendar · New Delhi
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-star sm:text-4xl">
              Vedic Panchang &amp; Muhurat Hub
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
              {dateDisplay} — Explore daily Panchang elements, Rahu Kaal, Choghadiya, Hora,
              Abhijit Muhurat, monthly calendars, and upcoming Hindu festivals.
            </p>
          </div>
          <Link
            to="/panchang/today"
            className="inline-flex items-center gap-2 rounded-full border-2 border-fg bg-gold px-5 py-2.5 text-sm font-extrabold text-on-gold shadow-[3px_3px_0_0_var(--p-line)] transition hover:-translate-y-0.5"
          >
            Open Today&apos;s Panchang
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-fg/15 bg-ink/50 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-haze">Tithi</div>
            <div className="mt-1 text-sm font-extrabold text-star">{r?.tithi?.name || "—"}</div>
            <div className="mt-0.5 text-[11px] text-mist">{r?.tithi?.type || adv?.masa?.paksha || ""}</div>
          </div>
          <div className="rounded-2xl border border-fg/15 bg-ink/50 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-haze">Nakshatra</div>
            <div className="mt-1 text-sm font-extrabold text-star">{r?.nakshatra?.name || "—"}</div>
            <div className="mt-0.5 text-[11px] text-mist">{r?.nakshatra?.lord ? `Lord: ${r.nakshatra.lord}` : ""}</div>
          </div>
          <div className="rounded-2xl border border-fg/15 bg-ink/50 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-haze">Yoga &amp; Karana</div>
            <div className="mt-1 text-sm font-extrabold text-star">{r?.yoga?.name || "—"}</div>
            <div className="mt-0.5 text-[11px] text-mist">{r?.karana?.name ? `Karana: ${r.karana.name}` : ""}</div>
          </div>
          <div className="rounded-2xl border border-fg/15 bg-ink/50 p-3.5">
            <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-haze">
              <Sunset className="h-3 w-3 text-gold" /> Sun Timings
            </div>
            <div className="mt-1 text-sm font-extrabold text-star">{adv?.sun_rise || "—"}</div>
            <div className="mt-0.5 text-[11px] text-mist">Set: {adv?.sun_set || "—"}</div>
          </div>
          <div className="rounded-2xl border border-lagoon/30 bg-lagoon/10 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-lagoon">Abhijit Muhurat</div>
            <div className="mt-1 text-xs font-extrabold text-star sm:text-sm">{abhijit}</div>
            <div className="mt-0.5 text-[11px] text-lagoon/90">Auspicious</div>
          </div>
          <div className="rounded-2xl border border-rose/30 bg-rose/10 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose">Rahu Kaal</div>
            <div className="mt-1 text-xs font-extrabold text-star sm:text-sm">{r?.rahukaal || "—"}</div>
            <div className="mt-0.5 text-[11px] text-rose/90">Inauspicious</div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.to}
                  to={card.to}
                  className="panel group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:border-gold"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${card.iconCls}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${card.badgeCls}`}>
                        {card.badge}
                      </span>
                    </div>
                    <h2 className="mt-3.5 font-display text-lg font-extrabold text-star group-hover:text-gold">
                      {card.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-mist">{card.desc}</p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-gold">
                    <span>Explore</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </section>

          {upcomingFestivals.length > 0 && (
            <section className="panel p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gold/30 bg-gold/15 text-gold">
                    <Flame className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-lg font-extrabold text-star">Upcoming Hindu Festivals</h2>
                </div>
                <Link
                  to="/panchang/festivals"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-gold hover:underline"
                >
                  View all festivals <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {upcomingFestivals.map((f: any, idx: number) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="rounded-2xl border border-fg/15 bg-ink/45 p-4 transition hover:border-gold/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-gold/30 bg-gold/15 px-2.5 py-0.5 text-[11px] font-bold text-gold">
                        {f.isoDate
                          ? new Date(f.isoDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : f.date || ""}
                      </span>
                      {f.tithi && <span className="text-[11px] font-medium text-haze">{f.tithi}</span>}
                    </div>
                    <div className="mt-2 text-sm font-extrabold text-star">{f.name}</div>
                    {f.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-mist">{f.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="lg:col-span-4">
          <PanchangSidebarLinks />
        </div>
      </div>
    </main>
  );
}
