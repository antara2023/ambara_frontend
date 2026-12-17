import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  LocateFixed,
  MapPin,
  Moon,
  Share2,
  Sparkles,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import { getLocationSuggestions, reverseGeocodeCity } from "~/apis/Panchang";
import { POPULAR_CITIES, formatDdMmYyyy, formatIsoDate } from "~/utils/panchangShared";
import { calculateAbhijitMuhurat, calculateChoghadiyas, calculateRahuKaal } from "~/utils/muhuratCalculators";
import { PanchangSidebarLinks } from "./PanchangSidebarLinks";
import { TodayLagnaChart } from "./TodayLagnaChart";

const PANCHANG_FAQS = [
  {
    q: "What are the five elements of Vedic Panchang?",
    a: "Panchang consists of five limbs: Vara (weekday), Tithi (lunar day), Nakshatra (lunar mansion), Yoga (luni-solar combination), and Karana (half of a Tithi). Together they evaluate auspiciousness for daily rituals and decisions.",
  },
  {
    q: "Why do Panchang timings change by city?",
    a: "Sunrise and sunset depend on geographic latitude and longitude. Because Rahu Kaal, Choghadiya, Hora, and Abhijit Muhurat are divided from local sunrise to sunset, timings shift between cities like New Delhi and Mumbai.",
  },
  {
    q: "What is Abhijit Muhurat and when should it be used?",
    a: "Abhijit Muhurat is the 8th of 15 daytime muhurtas centered around solar noon (roughly 48 minutes). It is considered auspicious for starting important work, travel, or ceremonies.",
  },
  {
    q: "What should be avoided during Rahu Kaal?",
    a: "Rahu Kaal is a ~90-minute inauspicious window each day ruled by Rahu. Traditional Vedic guidance advises avoiding new launches, agreements, weddings, or major purchases during this window.",
  },
];

export function TodayPanchangView({
  dailyData,
  citySlug,
  cityLabel,
  dateDisplay,
  isoDate,
  apiUrl,
  loading = false,
  onSelectCity,
  onSelectDate,
}: {
  dailyData: any;
  citySlug: string;
  cityLabel: string;
  dateDisplay: string;
  isoDate: string;
  apiUrl: string;
  loading?: boolean;
  onSelectCity?: (slug: string, label?: string) => void;
  onSelectDate?: (dd: string, mm: string, yyyy: string) => void;
}) {
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Array<{ label: string; lat: number; lon: number }>>([]);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      getLocationSuggestions(q, apiUrl).then((res) => setSuggestions(res || []));
    }, 250);
    return () => clearTimeout(timer);
  }, [cityQuery, apiUrl]);

  const sunrise = dailyData?.advanced_details?.sun_rise || dailyData?.sunrise || "06:48 AM";
  const sunset = dailyData?.advanced_details?.sun_set || dailyData?.sunset || "05:42 PM";
  const moonrise = dailyData?.advanced_details?.moon_rise || dailyData?.moonrise || "02:15 PM";
  const moonset = dailyData?.advanced_details?.moon_set || dailyData?.moonset || "02:40 AM";

  const [yNum, mNum, dNum] = isoDate.split("-").map(Number);
  const currentDateObj = new Date(yNum || 2026, (mNum || 1) - 1, dNum || 1);
  const dayOfWeek = currentDateObj.getDay();

  const rahuCalc = calculateRahuKaal(sunrise, sunset, dayOfWeek);
  const abhijitCalc = calculateAbhijitMuhurat(sunrise, sunset);
  const choghadiyas = calculateChoghadiyas(sunrise, sunset, dayOfWeek);

  const abhijitRange =
    dailyData?.advanced_details?.abhijit_muhurta?.start && dailyData?.advanced_details?.abhijit_muhurta?.end
      ? `${dailyData.advanced_details.abhijit_muhurta.start} – ${dailyData.advanced_details.abhijit_muhurta.end}`
      : abhijitCalc.range;
  const rahuRange = dailyData?.rahukaal || rahuCalc.range;

  const shiftDate = (delta: number) => {
    const next = new Date(currentDateObj);
    next.setDate(next.getDate() + delta);
    const dd = String(next.getDate()).padStart(2, "0");
    const mm = String(next.getMonth() + 1).padStart(2, "0");
    const yyyy = String(next.getFullYear());
    onSelectDate?.(dd, mm, yyyy);
  };

  const next7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentDateObj);
    d.setDate(d.getDate() + i);
    return {
      iso: formatIsoDate(d),
      dd: String(d.getDate()).padStart(2, "0"),
      mm: String(d.getMonth() + 1).padStart(2, "0"),
      yyyy: String(d.getFullYear()),
      label: d.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }),
    };
  });

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const res = await reverseGeocodeCity(pos.coords.latitude, pos.coords.longitude, apiUrl);
        setLocating(false);
        if (res?.slug) {
          onSelectCity?.(res.slug, res.city);
          setCityModalOpen(false);
        }
      },
      () => setLocating(false),
      { timeout: 8000 },
    );
  };

  const shareText = `Today's Panchang (${dateDisplay}) for ${cityLabel}: Tithi ${dailyData?.tithi?.name || "—"}, Nakshatra ${dailyData?.nakshatra?.name || "—"}, Rahu Kaal ${rahuRange}, Abhijit ${abhijitRange}.`;

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="border-b border-fg/10 bg-gradient-to-b from-night/80 to-ink py-6 sm:py-9">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="panel p-5 sm:p-8">
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-haze sm:text-sm">
              <Link to="/" className="hover:text-star">Home</Link>
              <ChevronRight size={14} />
              <Link to="/panchang" className="hover:text-star">Panchang</Link>
              <ChevronRight size={14} />
              <span className="font-semibold text-gold" aria-current="page">Today&apos;s Panchang</span>
            </nav>

            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <h1 className="font-display text-3xl font-bold text-star sm:text-4xl lg:text-5xl">
                  Today&apos;s Panchang
                </h1>
                <p className="mt-2 text-sm text-mist sm:text-base">
                  {dateDisplay} · {cityLabel} · Sidereal Lahiri Vedic Almanac
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {/* City Picker Button */}
                  <button
                    type="button"
                    onClick={() => setCityModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold px-4 py-2 text-xs font-bold text-on-gold shadow-sm transition hover:opacity-90"
                  >
                    <MapPin size={14} />
                    <span>{cityLabel}</span>
                    <span className="rounded-full bg-ink/15 px-2 py-0.5 text-[0.65rem] uppercase">Change</span>
                  </button>

                  {/* Date Segmented Control */}
                  <div className="inline-flex items-center rounded-full border border-aurora/40 bg-ink/50 p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => shiftDate(-1)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-mist transition hover:bg-fg/10 hover:text-star"
                    >
                      <ChevronLeft size={14} />
                      <span>Yesterday</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-aurora/20 px-3 py-1.5 text-star transition hover:bg-aurora/30"
                    >
                      <Calendar size={13} />
                      <span>Pick a date</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftDate(1)}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-mist transition hover:bg-fg/10 hover:text-star"
                    >
                      <span>Tomorrow</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-fg/15 bg-fg/5 px-3.5 py-2 text-xs font-semibold text-mist transition hover:border-gold/40 hover:text-star"
                  >
                    <Share2 size={13} />
                    <span>Share</span>
                  </a>
                </div>
              </div>

              {/* Today at a Glance */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-fg/10 bg-ink/50 p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-gold">Today at a Glance</p>
                    {loading && <span className="text-[0.7rem] text-aurora">Updating…</span>}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-fg/10 bg-fg/[0.03] p-3">
                      <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Abhijit</p>
                      <p className="mt-1 text-xs font-bold text-lagoon">{abhijitRange}</p>
                    </div>
                    <div className="rounded-xl border border-fg/10 bg-fg/[0.03] p-3">
                      <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Rahu Kaal</p>
                      <p className="mt-1 text-xs font-bold text-rose">{rahuRange}</p>
                    </div>
                    <div className="rounded-xl border border-fg/10 bg-fg/[0.03] p-3">
                      <p className="text-[0.65rem] font-bold uppercase tracking-wider text-haze">Sunrise</p>
                      <p className="mt-1 text-xs font-bold text-gold">{sunrise}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Sidebar */}
      <main className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Panchang Five Elements */}
            <section className="panel p-5 sm:p-6">
              <h2 className="font-display text-2xl font-semibold text-star">Panchang Five Elements (Panchanga)</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { label: "Tithi", name: dailyData?.tithi?.name || "—", sub: dailyData?.tithi?.end ? `Ends ${dailyData.tithi.end}` : dailyData?.tithi?.type || "" },
                  { label: "Nakshatra", name: dailyData?.nakshatra?.name || "—", sub: dailyData?.nakshatra?.end ? `Ends ${dailyData.nakshatra.end}` : "" },
                  { label: "Yoga", name: dailyData?.yoga?.name || "—", sub: dailyData?.yoga?.end ? `Ends ${dailyData.yoga.end}` : "" },
                  { label: "Karana", name: dailyData?.karana?.name || "—", sub: dailyData?.karana?.end ? `Ends ${dailyData.karana.end}` : "" },
                  { label: "Vara (Weekday)", name: dailyData?.day?.name || dailyData?.advanced_details?.vaara || currentDateObj.toLocaleDateString("en-US", { weekday: "long" }), sub: dailyData?.rasi?.name ? `Moon Sign: ${dailyData.rasi.name}` : "" },
                  { label: "Hindu Month & Samvat", name: dailyData?.advanced_details?.masa?.purnimanta_name || "Pausha", sub: dailyData?.advanced_details?.years?.vikram_samvaat ? `Vikram Samvat ${dailyData.advanced_details.years.vikram_samvaat}` : "Vikram Samvat 2083" },
                ].map((el) => (
                  <div key={el.label} className="rounded-xl border border-fg/10 bg-ink/40 p-4">
                    <p className="text-[0.7rem] font-bold uppercase tracking-wider text-haze">{el.label}</p>
                    <p className="mt-1 text-base font-bold text-star">{el.name}</p>
                    {el.sub && <p className="mt-0.5 text-xs text-mist">{el.sub}</p>}
                  </div>
                ))}
              </div>
            </section>

            {/* Sun & Moon + Live Lagna Chart */}
            <section className="grid gap-6 md:grid-cols-2">
              <div className="panel p-5 sm:p-6">
                <h2 className="font-display text-xl font-semibold text-star">Sunrise, Sunset &amp; Moon</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-haze"><Sun size={13} className="text-gold" /> Sunrise</p>
                    <p className="mt-1 text-sm font-bold text-star">{sunrise}</p>
                  </div>
                  <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-haze"><Sunset size={13} className="text-rose" /> Sunset</p>
                    <p className="mt-1 text-sm font-bold text-star">{sunset}</p>
                  </div>
                  <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-haze"><Moon size={13} className="text-aurora" /> Moonrise</p>
                    <p className="mt-1 text-sm font-bold text-star">{moonrise}</p>
                  </div>
                  <div className="rounded-xl border border-fg/10 bg-ink/40 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs text-haze"><Moon size={13} className="text-lagoon" /> Moonset</p>
                    <p className="mt-1 text-sm font-bold text-star">{moonset}</p>
                  </div>
                </div>
              </div>

              <TodayLagnaChart planets={dailyData?.planets} dateDisplay={dateDisplay} cityLabel={cityLabel} />
            </section>

            {/* Auspicious & Inauspicious Timings */}
            <section className="grid gap-6 md:grid-cols-2">
              <div className="panel p-5 sm:p-6">
                <div className="flex items-center gap-2 text-lagoon">
                  <Sparkles size={17} />
                  <h2 className="font-display text-xl font-semibold text-star">Auspicious Timings</h2>
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Abhijit Muhurat</span>
                    <span className="font-bold text-lagoon">{abhijitRange}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Brahma Muhurat</span>
                    <span className="font-bold text-star">{abhijitCalc.brahmaRange}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Vijay Muhurat</span>
                    <span className="font-bold text-star">{abhijitCalc.vijayRange}</span>
                  </div>
                </div>
              </div>

              <div className="panel p-5 sm:p-6">
                <div className="flex items-center gap-2 text-rose">
                  <Clock size={17} />
                  <h2 className="font-display text-xl font-semibold text-star">Inauspicious Timings</h2>
                </div>
                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Rahu Kaal</span>
                    <span className="font-bold text-rose">{rahuRange}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Yamaganda</span>
                    <span className="font-bold text-star">{dailyData?.yamakanta || rahuCalc.yamaRange}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-fg/10 bg-ink/40 px-3.5 py-2.5">
                    <span className="text-mist">Gulika Kaal</span>
                    <span className="font-bold text-star">{dailyData?.gulika || rahuCalc.gulikaRange}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Day & Night Choghadiya Preview */}
            <section className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-star">Day &amp; Night Choghadiya</h2>
                <Link to={`/panchang/choghadiya?city=${citySlug}&date=${isoDate}`} className="text-xs font-bold text-gold hover:underline">
                  Full Choghadiya Table →
                </Link>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gold">Day Choghadiya</p>
                  <div className="space-y-1.5 text-xs">
                    {choghadiyas.day.map((slot) => (
                      <div key={slot.index} className="flex items-center justify-between rounded-lg border border-fg/10 bg-ink/40 px-3 py-2">
                        <span className={`font-bold ${slot.auspicious ? "text-lagoon" : "text-rose"}`}>{slot.name}</span>
                        <span className="text-mist">{slot.start} – {slot.end}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-aurora">Night Choghadiya</p>
                  <div className="space-y-1.5 text-xs">
                    {choghadiyas.night.map((slot) => (
                      <div key={slot.index} className="flex items-center justify-between rounded-lg border border-fg/10 bg-ink/40 px-3 py-2">
                        <span className={`font-bold ${slot.auspicious ? "text-lagoon" : "text-rose"}`}>{slot.name}</span>
                        <span className="text-mist">{slot.start} – {slot.end}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Next 7 Days & Popular Cities (in-place switchers) */}
            <section className="panel p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-star">Next 7 Days Panchang</h2>
                <div className="mt-3 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
                  {next7Days.map((d) => {
                    const active = d.iso === isoDate;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => onSelectDate?.(d.dd, d.mm, d.yyyy)}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-gold bg-gold text-on-gold"
                            : "border-fg/15 bg-ink/40 text-mist hover:border-gold/40 hover:text-star"
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-fg/10 pt-4">
                <h2 className="font-display text-xl font-semibold text-star">Popular Cities</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {POPULAR_CITIES.map((c) => {
                    const active = c.slug === citySlug;
                    return (
                      <button
                        key={c.slug}
                        type="button"
                        onClick={() => onSelectCity?.(c.slug, c.name)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-aurora bg-aurora/20 text-star"
                            : "border-fg/15 bg-ink/40 text-mist hover:border-aurora/40 hover:text-star"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* FAQs */}
            <section className="panel p-5 sm:p-6">
              <h2 className="font-display text-2xl font-semibold text-star">Panchang FAQs</h2>
              <div className="mt-4 space-y-3">
                {PANCHANG_FAQS.map((f) => (
                  <div key={f.q} className="rounded-xl border border-fg/10 bg-ink/40 p-4">
                    <h3 className="text-sm font-bold text-star">{f.q}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-mist sm:text-sm">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6 lg:col-span-4">
            <PanchangSidebarLinks />
          </div>
        </div>
      </main>

      {/* City Picker Modal */}
      {cityModalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Select city">
          <div className="panel w-full max-w-md p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-star">Select City</h3>
              <button type="button" onClick={() => setCityModalOpen(false)} className="rounded-lg p-1 text-mist hover:text-star">
                <X size={18} />
              </button>
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search city..."
                className="field flex-1 text-sm"
              />
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/15 px-3 text-xs font-bold text-gold hover:bg-gold/25"
              >
                <LocateFixed size={14} />
                <span>{locating ? "..." : "Locate Me"}</span>
              </button>
            </div>

            {suggestions.length > 0 && (
              <div className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-xl border border-fg/10 bg-ink/50 p-2">
                {suggestions.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      const slug = s.label.split(",")[0].trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
                      onSelectCity?.(slug, s.label.split(",")[0].trim());
                      setCityModalOpen(false);
                    }}
                    className="block w-full rounded-lg px-3 py-1.5 text-left text-xs text-mist hover:bg-fg/10 hover:text-star"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-4 text-[0.7rem] font-bold uppercase tracking-wider text-haze">Popular Cities</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {POPULAR_CITIES.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    onSelectCity?.(c.slug, c.name);
                    setCityModalOpen(false);
                  }}
                  className="rounded-full border border-fg/15 bg-ink/40 px-3 py-1 text-xs font-semibold text-mist hover:border-gold/40 hover:text-star"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Date Picker Modal */}
      {dateModalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Pick a date">
          <div className="panel w-full max-w-sm p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-star">Pick a Date</h3>
              <button type="button" onClick={() => setDateModalOpen(false)} className="rounded-lg p-1 text-mist hover:text-star">
                <X size={18} />
              </button>
            </div>
            <input
              type="date"
              value={isoDate}
              onChange={(e) => {
                const v = e.target.value;
                if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
                  const [yyyy, mm, dd] = v.split("-");
                  onSelectDate?.(dd, mm, yyyy);
                  setDateModalOpen(false);
                }
              }}
              className="field mt-4 w-full text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
