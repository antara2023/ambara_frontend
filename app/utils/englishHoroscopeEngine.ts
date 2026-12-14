import type { EnZodiac } from "~/constants/hindiZodiac";

export type SignMeta = {
  slug: EnZodiac;
  name: string;
  rashi: string;
  rashiHi: string;
  glyph: string;
  vedicDates: string;
  westernDates: string;
  ruler: string;
  element: "Fire" | "Earth" | "Air" | "Water";
  defaultLuckyNumber: string;
  defaultLuckyColor: string;
  defaultColorHex: string;
};

export const ENGLISH_SIGN_METAS: SignMeta[] = [
  { slug: "aries", name: "Aries", rashi: "Mesha", rashiHi: "मेष", glyph: "♈︎", vedicDates: "Apr 14 – May 14", westernDates: "Mar 21 – Apr 19", ruler: "Mars", element: "Fire", defaultLuckyNumber: "9", defaultLuckyColor: "Coral Red", defaultColorHex: "#E05A47" },
  { slug: "taurus", name: "Taurus", rashi: "Vrishabha", rashiHi: "वृषभ", glyph: "♉︎", vedicDates: "May 15 – Jun 14", westernDates: "Apr 20 – May 20", ruler: "Venus", element: "Earth", defaultLuckyNumber: "6", defaultLuckyColor: "Emerald Green", defaultColorHex: "#2E9E75" },
  { slug: "gemini", name: "Gemini", rashi: "Mithuna", rashiHi: "मिथुन", glyph: "♊︎", vedicDates: "Jun 15 – Jul 16", westernDates: "May 21 – Jun 20", ruler: "Mercury", element: "Air", defaultLuckyNumber: "5", defaultLuckyColor: "Mint Green", defaultColorHex: "#44D7C7" },
  { slug: "cancer", name: "Cancer", rashi: "Karka", rashiHi: "कर्क", glyph: "♋︎", vedicDates: "Jul 17 – Aug 16", westernDates: "Jun 21 – Jul 22", ruler: "Moon", element: "Water", defaultLuckyNumber: "2", defaultLuckyColor: "Pearl White", defaultColorHex: "#EEEAF8" },
  { slug: "leo", name: "Leo", rashi: "Simha", rashiHi: "सिंह", glyph: "♌︎", vedicDates: "Aug 17 – Sep 16", westernDates: "Jul 23 – Aug 22", ruler: "Sun", element: "Fire", defaultLuckyNumber: "1", defaultLuckyColor: "Saffron Gold", defaultColorHex: "#F3B94D" },
  { slug: "virgo", name: "Virgo", rashi: "Kanya", rashiHi: "कन्या", glyph: "♍︎", vedicDates: "Sep 17 – Oct 17", westernDates: "Aug 23 – Sep 22", ruler: "Mercury", element: "Earth", defaultLuckyNumber: "5", defaultLuckyColor: "Olive Sage", defaultColorHex: "#7FA86B" },
  { slug: "libra", name: "Libra", rashi: "Tula", rashiHi: "तुला", glyph: "♎︎", vedicDates: "Oct 18 – Nov 16", westernDates: "Sep 23 – Oct 22", ruler: "Venus", element: "Air", defaultLuckyNumber: "6", defaultLuckyColor: "Rose Pink", defaultColorHex: "#FF6F9C" },
  { slug: "scorpio", name: "Scorpio", rashi: "Vrishchika", rashiHi: "वृश्चिक", glyph: "♏︎", vedicDates: "Nov 17 – Dec 15", westernDates: "Oct 23 – Nov 21", ruler: "Mars", element: "Water", defaultLuckyNumber: "8", defaultLuckyColor: "Deep Maroon", defaultColorHex: "#A8414F" },
  { slug: "sagittarius", name: "Sagittarius", rashi: "Dhanu", rashiHi: "धनु", glyph: "♐︎", vedicDates: "Dec 16 – Jan 14", westernDates: "Nov 22 – Dec 21", ruler: "Jupiter", element: "Fire", defaultLuckyNumber: "3", defaultLuckyColor: "Amber Yellow", defaultColorHex: "#F8D58E" },
  { slug: "capricorn", name: "Capricorn", rashi: "Makara", rashiHi: "मकर", glyph: "♑︎", vedicDates: "Jan 15 – Feb 12", westernDates: "Dec 22 – Jan 19", ruler: "Saturn", element: "Earth", defaultLuckyNumber: "8", defaultLuckyColor: "Indigo", defaultColorHex: "#8B7BFF" },
  { slug: "aquarius", name: "Aquarius", rashi: "Kumbha", rashiHi: "कुंभ", glyph: "♒︎", vedicDates: "Feb 13 – Mar 14", westernDates: "Jan 20 – Feb 18", ruler: "Saturn", element: "Air", defaultLuckyNumber: "4", defaultLuckyColor: "Sky Teal", defaultColorHex: "#44D7C7" },
  { slug: "pisces", name: "Pisces", rashi: "Meena", rashiHi: "मीन", glyph: "♓︎", vedicDates: "Mar 15 – Apr 13", westernDates: "Feb 19 – Mar 20", ruler: "Jupiter", element: "Water", defaultLuckyNumber: "7", defaultLuckyColor: "Golden Ochre", defaultColorHex: "#F3B94D" },
];

const COLOR_MAP: Record<string, string> = {
  red: "#E05A47", coral: "#FF7C5C", crimson: "#C0392B", maroon: "#A8414F",
  gold: "#F3B94D", saffron: "#F3B94D", yellow: "#F8D58E", amber: "#F3B94D", ochre: "#E5A93B",
  green: "#2ECC71", emerald: "#2E9E75", mint: "#44D7C7", sage: "#7FA86B", olive: "#7FA86B",
  blue: "#5F7BFF", indigo: "#8B7BFF", teal: "#44D7C7", cyan: "#44D7C7", sky: "#6EC6FF",
  pink: "#FF6F9C", rose: "#FF6F9C", magenta: "#E85D9E", purple: "#8B7BFF", violet: "#8B7BFF",
  white: "#EEEAF8", pearl: "#EEEAF8", silver: "#C5C2DB", cream: "#F8EEDB", orange: "#FF9F43",
};

export function resolveColorHex(colorName?: string, fallback = "#F3B94D"): string {
  if (!colorName) return fallback;
  const lower = colorName.toLowerCase();
  for (const [key, hex] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return fallback;
}

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta",
  "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const HOUSE_THEMES: Record<number, { theme: string; tone: "Supportive" | "Mixed" | "Go gently"; love: string; career: string; finance: string; health: string; family: string; remedy: string }> = {
  1: { theme: "Personal clarity & fresh momentum", tone: "Supportive", love: "Warm self-confidence draws open, honest affection today.", career: "Lead key conversations early while focus is sharpest.", finance: "Steady judgment keeps impulse spending in check.", health: "High vitality; channel energy into a brisk walk.", family: "Your calm mood sets a welcoming tone at home.", remedy: "Offer water to the rising Sun and wear clean light hues." },
  2: { theme: "Values, speech & steady resources", tone: "Supportive", love: "Gentle, sincere words deepen trust with someone close.", career: "Good day for budget reviews, pricing, and clear proposals.", finance: "Favor long-term savings over quick speculative moves.", health: "Favor warm, freshly cooked meals and steady hydration.", family: "A practical discussion brings agreement on household plans.", remedy: "Speak mindfully and share sweets with family." },
  3: { theme: "Initiative, courage & short journeys", tone: "Supportive", love: "Playful messages or a short outing sparks closeness.", career: "Follow up on pending emails and pitch new ideas.", finance: "Small side-efforts and skill investments pay off.", health: "Stretch shoulders and neck between desk sessions.", family: "Siblings or close friends bring helpful news.", remedy: "Donate green fodder or wear a touch of emerald/teal." },
  4: { theme: "Home, peace & emotional grounding", tone: "Mixed", love: "Seek quiet comfort together rather than heavy debates.", career: "Work steadily from a calm, organized workspace.", finance: "Home or property expenses benefit from a second look.", health: "Prioritize restful sleep and slow evening wind-down.", family: "Quality time at home restores emotional balance.", remedy: "Light a ghee lamp at dusk for inner calm." },
  5: { theme: "Creativity, romance & joyful expression", tone: "Supportive", love: "Romantic warmth and heartfelt gestures flow naturally.", career: "Creative problem-solving earns recognition from peers.", finance: "Stick to well-researched plans rather than luck alone.", health: "Light cardio and joyful hobbies lift your spirits.", family: "Children or younger relatives bring cheerful energy.", remedy: "Chant Om Namo Bhagavate Vasudevaya or wear saffron." },
  6: { theme: "Discipline, service & overcoming friction", tone: "Mixed", love: "Avoid nitpicking small habits; lead with patience.", career: "Methodical checklists help you clear tough backlogs.", finance: "Review recurring bills and clear small dues.", health: "Consistent hydration and light meals support digestion.", family: "Lend a practical hand without taking on everyone's stress.", remedy: "Feed birds or offer a small act of service." },
  7: { theme: "Partnerships, balance & agreements", tone: "Supportive", love: "Mutual understanding makes compromise effortless today.", career: "Strong alignment for client calls and collaborations.", finance: "Joint financial plans benefit from transparent numbers.", health: "Balanced pacing prevents afternoon fatigue.", family: "Partner or spouse brings supportive perspective.", remedy: "Offer white flowers or practice gratitude before meals." },
  8: { theme: "Deep reflection & quiet transformation", tone: "Go gently", love: "Give space for honest feelings without forcing quick answers.", career: "Research behind the scenes; avoid hasty confrontations.", finance: "Double-check tax, insurance, and shared account details.", health: "Take extra care with rest and avoid overexertion.", family: "Keep sensitive topics calm and unhurried.", remedy: "Meditate quietly for 10 minutes or chant Om Namah Shivaya." },
  9: { theme: "Wisdom, perspective & fortunate timing", tone: "Supportive", love: "Shared values and future dreams bring you closer.", career: "Mentors and senior contacts offer timely guidance.", finance: "Ethical, patient choices strengthen long-term wealth.", health: "Fresh morning air boosts clarity and stamina.", family: "Blessings from elders brighten the atmosphere.", remedy: "Read an inspiring verse or wear warm yellow/gold." },
  10: { theme: "Visibility, responsibility & career strides", tone: "Supportive", love: "Balance work commitments with a thoughtful check-in.", career: "Visible progress on flagship tasks builds credibility.", finance: "Professional diligence opens steady earning avenues.", health: "Protect posture and take brief screen breaks.", family: "Family feels proud of your steady dedication.", remedy: "Begin work with a clear intention and tidy desk." },
  11: { theme: "Community, gains & fulfilled goals", tone: "Supportive", love: "Social warmth and shared laughter strengthen bonds.", career: "Networking and team collaboration unlock new leads.", finance: "A favorable window for recovering dues or reviewing gains.", health: "Group walks or light movement feel energizing.", family: "Friends and extended family share good cheer.", remedy: "Share a kind word or small charity with someone in need." },
  12: { theme: "Rest, release & quiet preparation", tone: "Go gently", love: "Gentle reassurance matters more than grand gestures.", career: "Wrap up loose ends quietly; save major launches for tomorrow.", finance: "Hold off on non-essential purchases today.", health: "Early bedtime and screen-free rest recharge you deeply.", family: "Respect everyone's need for quiet breathing room.", remedy: "Practice slow breathing before sleep." },
};

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export type EnglishSignDaily = SignMeta & {
  moonSign: string;
  moonHouse: number;
  moonHouseLabel: string;
  nakshatra: string;
  tithi: string;
  tone: "Supportive" | "Mixed" | "Go gently";
  theme: string;
  overview: string;
  love: string;
  career: string;
  finance: string;
  health: string;
  family: string;
  remedies: string;
  subSections: {
    love: { singles: string; couples: string };
    career: { jobs: string; work: string };
    finance: { money: string; savings: string };
    health: { energy: string; routine: string };
    family: { home: string; elders: string };
  };
  scores: { overall: number; love: number; career: number; health: number; money: number; family: number };
  luckyNumber: string;
  luckyColor: string;
  luckyColorHex: string;
};

export function getEnglishDailyHoroscopeMaster(date: Date, apiDataMap?: Record<string, any>) {
  // Approximate sidereal Moon sign index (changes ~every 2.25 days)
  const daysSinceEpoch = Math.floor(date.getTime() / 86_400_000);
  const moonSignIndex = Math.abs(Math.floor((daysSinceEpoch * 12) / 27.32)) % 12;
  const moonSignMeta = ENGLISH_SIGN_METAS[moonSignIndex];
  const nakshatra = NAKSHATRAS[Math.abs(daysSinceEpoch) % NAKSHATRAS.length];
  const tithiNum = (Math.abs(daysSinceEpoch) % 15) + 1;
  const paksha = Math.abs(daysSinceEpoch) % 30 < 15 ? "Shukla" : "Krishna";
  const tithi = `${paksha} ${ordinal(tithiNum)}`;

  const signs: EnglishSignDaily[] = ENGLISH_SIGN_METAS.map((meta, idx) => {
    const moonHouse = ((moonSignIndex - idx + 12) % 12) + 1;
    const h = HOUSE_THEMES[moonHouse];
    const api = apiDataMap?.[meta.slug];
    const scores = api?.scores || {
      love: 0,
      career: 0,
      health: 0,
      money: 0,
      family: 0,
      overall: 0,
    };
    if (scores.overall === 0 && (scores.love || scores.career || scores.health || scores.money)) {
      scores.overall = Math.round((scores.love + scores.career + scores.health + scores.money + (scores.family || 0)) / 5);
    }

    const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);
    const luckyColor = str(api?.lucky_color) || str(api?.luckyColor) || "";
    const luckyNumber = str(api?.lucky_number) || str(api?.luckyNumber) || (api?.lucky_number ? String(api.lucky_number) : "");

    return {
      ...meta,
      moonSign: moonSignMeta.name,
      moonHouse,
      moonHouseLabel: `Moon in your ${ordinal(moonHouse)} house`,
      nakshatra,
      tithi,
      tone: h.tone,
      theme: h.theme,
      overview: str(api?.sections?.overview?.en) || str(api?.para) || str(api?.reading?.en) || "",
      love: str(api?.sections?.love?.en) || str(api?.love?.en) || str(api?.love) || "",
      career: str(api?.sections?.career?.en) || str(api?.career?.en) || str(api?.career) || "",
      finance: str(api?.sections?.finance?.en) || str(api?.money?.en) || str(api?.money) || "",
      health: str(api?.sections?.health?.en) || str(api?.health?.en) || str(api?.health) || "",
      family: str(api?.sections?.family?.en) || str(api?.family?.en) || str(api?.family) || "",
      remedies: str(api?.sections?.remedies?.en) || str(api?.remedies?.en) || "",
      subSections: {
        love: {
          singles: str(api?.sections?.love?.singles?.en) || "",
          couples: str(api?.sections?.love?.couples?.en) || "",
        },
        career: {
          jobs: str(api?.sections?.career?.jobs?.en) || "",
          work: str(api?.sections?.career?.work?.en) || "",
        },
        finance: {
          money: str(api?.sections?.finance?.money?.en) || "",
          savings: str(api?.sections?.finance?.savings?.en) || "",
        },
        health: {
          energy: str(api?.sections?.health?.energy?.en) || "",
          routine: str(api?.sections?.health?.routine?.en) || "",
        },
        family: {
          home: str(api?.sections?.family?.home?.en) || "",
          elders: str(api?.sections?.family?.elders?.en) || "",
        },
      },
      scores,
      luckyNumber,
      luckyColor,
      luckyColorHex: resolveColorHex(luckyColor, meta.defaultColorHex),
    };
  });

  return {
    moonSign: moonSignMeta.name,
    nakshatra,
    tithi,
    signs,
  };
}
