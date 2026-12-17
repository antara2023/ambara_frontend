import { useEffect, useState } from "react";
import { Link, useMatches } from "react-router";
import { Calendar, Compass, MapPin, ShieldCheck, Sparkles, Sun, Sunset } from "lucide-react";
import { getDailyPanchang, getPlaceCoordinates } from "~/apis/Panchang";
import { formatDdMmYyyy } from "~/utils/panchangShared";
import { calculateAbhijitMuhurat, calculateRahuKaal } from "~/utils/muhuratCalculators";
import {
  EN_TO_HI_PERIOD,
  EN_TO_HI_ZODIAC,
  MAIN_PERIODS,
  PERIOD_LABELS,
  TODAY_TOPICS,
  type EnZodiac,
} from "~/constants/hindiZodiac";
import { ENGLISH_SIGN_METAS } from "~/utils/englishHoroscopeEngine";
import { CITIES, getCityTimings } from "~/utils/cityAstroTimings";
import type { Lang } from "~/lib/types";

export function horoscopeHubPath(_lang: Lang, enPeriod: string): string {
  return `/horoscope/${enPeriod}`;
}

export function horoscopeSpokePath(_lang: Lang, enPeriod: string, enSign: EnZodiac): string {
  return `/horoscope/${enPeriod}/${enSign}`;
}

export function TonePill({ tone, lang }: { tone: "Supportive" | "Mixed" | "Go gently" | "शुभ" | "मिश्रित" | "सावधानी"; lang: Lang }) {
  const isGood = tone === "Supportive" || tone === "शुभ";
  const isMixed = tone === "Mixed" || tone === "मिश्रित";
  const label =
    lang === "hi"
      ? isGood
        ? "शुभ"
        : isMixed
          ? "मिश्रित"
          : "सावधानी"
      : isGood
        ? "Supportive"
        : isMixed
          ? "Mixed"
          : "Go gently";
  const cls = isGood
    ? "bg-lagoon/15 text-lagoon border-lagoon/30"
    : isMixed
      ? "bg-gold/15 text-gold border-gold/30"
      : "bg-rose/15 text-rose border-rose/30";
  return <span className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold ${cls}`}>{label}</span>;
}

export function PeriodNavPills({
  currentType,
  lang,
  showYearly2027 = true,
  zodiac,
}: {
  currentType: string;
  lang: Lang;
  showYearly2027?: boolean;
  zodiac?: EnZodiac;
}) {
  const periods = MAIN_PERIODS.filter((p) => (p === "horoscope-2027" ? showYearly2027 : true));
  return (
    <nav
      aria-label="Horoscope periods"
      className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0"
    >
      {periods.map((p) => {
        const active = p === currentType;
        const label = PERIOD_LABELS[p]?.[lang === "hi" ? "shortHi" : "shortEn"] || p;
        return (
          <Link
            key={p}
            to={zodiac ? horoscopeSpokePath(lang, p, zodiac) : horoscopeHubPath(lang, p)}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
              active
                ? "border-gold bg-gold text-on-gold"
                : "border-fg/15 bg-night/70 text-mist hover:border-gold/50 hover:text-star"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function TopicNavPills({ currentType, lang }: { currentType: string; lang: Lang }) {
  return (
    <nav
      aria-label="Horoscope topics"
      className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0"
    >
      {TODAY_TOPICS.map((t) => {
        const active = t.type === currentType;
        return (
          <Link
            key={t.type}
            to={horoscopeHubPath(lang, t.type)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition ${
              active
                ? "border-aurora bg-aurora/20 text-star"
                : "border-fg/10 bg-fg/5 text-mist hover:border-aurora/40 hover:text-star"
            }`}
          >
            {lang === "hi" ? t.hi : t.en}
          </Link>
        );
      })}
    </nav>
  );
}

export function HoroscopeByline({ dateDisplay, lang }: { dateDisplay: string; lang: Lang }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs text-mist">
      <img
        src="/images/amritesh-bhaskar.jpg"
        alt="Amritesh Kumar Bhaskar"
        width={28}
        height={28}
        className="h-7 w-7 rounded-full border border-fg/20 object-cover"
      />
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <span>{lang === "hi" ? "समीक्षित:" : "Reviewed by"}</span>
        <strong className="font-bold text-star">Amritesh Kumar Bhaskar</strong>
        <a
          href="https://www.linkedin.com/in/amritesh-kumar-bhaskar-8174286b/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Amritesh Kumar Bhaskar on LinkedIn"
          className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-[#0A66C2] text-[10px] font-extrabold leading-none text-white transition hover:opacity-85"
        >
          in
        </a>
        <span>, Vedic Astrologer</span>
        <span aria-hidden="true">·</span>
        <span>
          {lang === "hi" ? "लेखक:" : "Written by"}{" "}
          <strong className="font-bold text-star">Ambara Team</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>{lang === "hi" ? `अंतिम समीक्षा ${dateDisplay}` : `Last reviewed ${dateDisplay}`}</span>
      </span>
    </div>
  );
}

// South Indian 4x4 grid sign layout (clockwise from top-left Pisces=11)
const SOUTH_GRID: (number | "CENTER")[][] = [
  [11, 0, 1, 2],
  [10, "CENTER", "CENTER", 3],
  [9, "CENTER", "CENTER", 4],
  [8, 7, 6, 5],
];

export function GocharKundliChart({
  moonSignName,
  dateDisplay,
  lang,
}: {
  moonSignName: string;
  dateDisplay: string;
  lang: Lang;
}) {
  const moonIdx = ENGLISH_SIGN_METAS.findIndex((m) => m.name.toLowerCase() === moonSignName.toLowerCase());

  const grid = (
    <div className="grid grid-cols-4 grid-rows-4 gap-1 rounded-2xl border border-gold/30 bg-ink/80 p-2">
      {SOUTH_GRID.flatMap((row, r) =>
        row.map((cell, c) => {
          if (cell === "CENTER") {
            if (r === 1 && c === 1) {
              return (
                <div
                  key="center"
                  className="col-span-2 row-span-2 flex flex-col items-center justify-center rounded-xl border border-fg/10 bg-night/90 p-2 text-center"
                >
                  <span className="font-display text-sm font-bold text-gold">{lang === "hi" ? "गोचर कुंडली" : "Gochar"}</span>
                  <span className="mt-0.5 text-[0.65rem] text-star">{dateDisplay}</span>
                  <span className="mt-0.5 text-[0.6rem] text-haze">Sidereal · Lahiri</span>
                </div>
              );
            }
            return null;
          }
          const sign = ENGLISH_SIGN_METAS[cell];
          const isMoon = cell === moonIdx;
          return (
            <div
              key={`${r}-${c}`}
              className={`flex min-h-[3.4rem] flex-col justify-between rounded-lg border p-1.5 text-[0.65rem] ${
                isMoon ? "border-gold bg-gold/15" : "border-fg/10 bg-night/60"
              }`}
            >
              <span className="flex items-center justify-between text-haze">
                <span>{sign.glyph}</span>
                <span>{lang === "hi" ? sign.rashiHi : sign.name.slice(0, 3)}</span>
              </span>
              {isMoon && (
                <span className="self-start rounded bg-gold px-1.5 py-0.5 text-[0.62rem] font-extrabold text-on-gold">
                  Mo
                </span>
              )}
            </div>
          );
        }),
      )}
    </div>
  );

  return (
    <div>
      <details className="panel p-4 lg:hidden">
        <summary className="cursor-pointer font-display text-sm font-bold text-star">
          {lang === "hi" ? "आज का गोचर चार्ट देखें (Sidereal · Lahiri)" : "View Today's Gochar Kundli Chart"}
        </summary>
        <div className="mt-3">{grid}</div>
      </details>
      <div className="panel hidden p-4 lg:block">
        <p className="eyebrow mb-2.5">{lang === "hi" ? "दक्षिण भारतीय गोचर चार्ट" : "Live South Indian Gochar Chart"}</p>
        {grid}
      </div>
    </div>
  );
}

export function useSelectedCity() {
  const [city, setCity] = useState("delhi");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vz-city");
      if (saved && CITIES.some((c) => c.key === saved)) setCity(saved);
    } catch {
      /* ignore */
    }
  }, []);
  const update = (next: string) => {
    setCity(next);
    try {
      localStorage.setItem("vz-city", next);
    } catch {
      /* ignore */
    }
  };
  return [city, update] as const;
}

export function TodaysSkyMenu({
  cityKey,
  onCityChange,
  date,
  moonSign,
  nakshatra,
  tithi,
  currentType,
  lang,
}: {
  cityKey: string;
  onCityChange: (c: string) => void;
  date: Date;
  moonSign: string;
  nakshatra: string;
  tithi: string;
  currentType: string;
  lang: Lang;
}) {
  const matches = useMatches();
  const rootData = matches.find((m) => m.id === "root")?.data as { env?: { apiUrl?: string } } | undefined;
  const apiUrl = rootData?.env?.apiUrl || "";
  const timings = getCityTimings(cityKey, date);
  const [livePanchang, setLivePanchang] = useState<any>(null);

  useEffect(() => {
    if (!apiUrl) return;
    let active = true;
    const cityObj = CITIES.find((c) => c.key === cityKey);
    const cityName = cityObj?.label || cityKey;
    const dateStr = formatDdMmYyyy(date);
    getPlaceCoordinates(cityName, apiUrl)
      .then((coords) =>
        getDailyPanchang(
          {
            date: dateStr,
            lat: coords?.lat ?? 28.6139,
            lon: coords?.lon ?? 77.209,
            tz: coords?.tz ?? 5.5,
            lang,
          },
          apiUrl,
        ),
      )
      .then((data) => {
        if (active && data) setLivePanchang(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cityKey, date, lang, apiUrl]);

  const adv = livePanchang?.advanced_details || {};
  const liveSunrise = adv?.sun_rise || timings.sunrise;
  const liveSunset = adv?.sun_set || timings.sunset;
  const muhuratCalc = calculateAbhijitMuhurat(liveSunrise, liveSunset);
  const rahuCalc = calculateRahuKaal(liveSunrise, liveSunset, date.getDay());

  const displaySunrise = liveSunrise;
  const displaySunset = liveSunset;
  const displayMoonSign = livePanchang?.rasi?.name || moonSign;
  const displayNakshatra = livePanchang?.nakshatra?.name || nakshatra;
  const displayTithi = livePanchang?.tithi?.name
    ? `${livePanchang.tithi.type ? `${livePanchang.tithi.type} ` : ""}${livePanchang.tithi.name}`
    : tithi;
  const displayRahuKaal = livePanchang?.rahukaal || rahuCalc.range || timings.rahuKaal;
  const displayAbhijit =
    adv?.abhijit_muhurta?.start && adv?.abhijit_muhurta?.end
      ? `${adv.abhijit_muhurta.start} – ${adv.abhijit_muhurta.end}`
      : muhuratCalc.range || timings.abhijit;
  const displayVijay = muhuratCalc.vijayRange || timings.vijayMuhurat;

  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
      <div className="panel p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow">{lang === "hi" ? "आज का आकाश और पंचांग" : "Today's Sky & Panchang"}</p>
          <Compass size={16} className="text-gold" />
        </div>

        {/* City Selector */}
        <label className="mt-3 block">
          <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-mist">
            <MapPin size={13} className="text-gold" />
            <span>{lang === "hi" ? "शहर चुनें" : "Select city"}</span>
          </span>
          <select
            value={cityKey}
            onChange={(e) => onCityChange(e.target.value)}
            className="field !py-2 text-xs"
          >
            {CITIES.map((c) => (
              <option key={c.key} value={c.key}>
                {lang === "hi" ? c.labelHi : c.label}
              </option>
            ))}
          </select>
        </label>

        <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="flex items-center gap-1 text-haze"><Sun size={12} className="text-gold" /> {lang === "hi" ? "सूर्योदय" : "Sunrise"}</dt>
            <dd className="mt-0.5 font-bold text-star">{displaySunrise}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="flex items-center gap-1 text-haze"><Sunset size={12} className="text-ember" /> {lang === "hi" ? "सूर्यास्त" : "Sunset"}</dt>
            <dd className="mt-0.5 font-bold text-star">{displaySunset}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "चंद्र राशि" : "Moon Sign"}</dt>
            <dd className="mt-0.5 font-bold text-gold">{displayMoonSign}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "नक्षत्र" : "Nakshatra"}</dt>
            <dd className="mt-0.5 font-bold text-star">{displayNakshatra}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "तिथि" : "Tithi"}</dt>
            <dd className="mt-0.5 font-bold text-star">{displayTithi}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "राहु काल" : "Rahu Kaal"}</dt>
            <dd className="mt-0.5 font-bold text-rose">{displayRahuKaal}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "अभिजीत मुहूर्त" : "Abhijit Muhurat"}</dt>
            <dd className="mt-0.5 font-bold text-lagoon">{displayAbhijit}</dd>
          </div>
          <div className="rounded-xl border border-fg/10 bg-ink/40 p-2.5">
            <dt className="text-haze">{lang === "hi" ? "विजय मुहूर्त" : "Vijay Muhurat"}</dt>
            <dd className="mt-0.5 font-bold text-lagoon">{displayVijay}</dd>
          </div>
        </dl>
      </div>

      {/* Quick Sign Jump */}
      <div className="panel p-5">
        <p className="eyebrow mb-3">{lang === "hi" ? "अपनी राशि चुनें" : "Jump to Zodiac Sign"}</p>
        <div className="flex flex-wrap gap-1.5">
          {ENGLISH_SIGN_METAS.map((m) => (
            <Link
              key={m.slug}
              to={horoscopeSpokePath(lang, currentType, m.slug)}
              className="rounded-full border border-fg/10 bg-fg/5 px-2.5 py-1 text-xs font-semibold text-mist hover:border-gold/50 hover:text-star"
            >
              {m.glyph} {lang === "hi" ? m.rashiHi : m.name}
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
