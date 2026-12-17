export type ChoghadiyaName = "Udveg" | "Char" | "Labh" | "Amrit" | "Kaal" | "Shubh" | "Rog";

export type ChoghadiyaSlot = {
  index: number;
  name: ChoghadiyaName;
  quality: "Best" | "Good" | "Neutral" | "Inauspicious";
  auspicious: boolean;
  start: string;
  end: string;
  startMin: number;
  endMin: number;
  meaning: string;
};

export type HoraPlanet = "Sun" | "Venus" | "Mercury" | "Moon" | "Saturn" | "Jupiter" | "Mars";

export type HoraSlot = {
  index: number;
  planet: HoraPlanet;
  quality: "Auspicious" | "Neutral" | "Challenging";
  start: string;
  end: string;
  startMin: number;
  endMin: number;
  favorableFor: string;
};

/** Parse "06:48 AM", "17:42", or "2:15 PM (Next Day)" into minutes from midnight (0..1439+). */
export function parseTimeToMinutes(timeStr?: string | null): number {
  if (!timeStr) return 360; // 06:00 AM default
  const cleaned = String(timeStr).replace(/\(.*?\)/g, "").trim();
  const ampmMatch = cleaned.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3].toUpperCase();
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return h * 60 + m;
  }
  const h24Match = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (h24Match) {
    const h = parseInt(h24Match[1], 10);
    const m = parseInt(h24Match[2], 10);
    return h * 60 + m;
  }
  return 360;
}

/** Format minutes from midnight into "06:48 AM" (wrapping 1440+ into next day). */
export function formatMinutesToTime(totalMinutes: number): string {
  const norm = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

const CHOGHADIYA_CYCLE: ChoghadiyaName[] = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"];
// Day start index in CHOGHADIYA_CYCLE for Sunday (0) .. Saturday (6)
const DAY_START_IDX = [0, 3, 6, 2, 5, 1, 4];
// Night start index in CHOGHADIYA_CYCLE for Sunday (0) .. Saturday (6)
const NIGHT_START_IDX = [5, 1, 4, 0, 3, 6, 2];

const CHOGHADIYA_META: Record<
  ChoghadiyaName,
  { quality: ChoghadiyaSlot["quality"]; auspicious: boolean; meaning: string }
> = {
  Amrit: { quality: "Best", auspicious: true, meaning: "Nectar-like period ideal for all sacred rituals, beginnings, and major commitments." },
  Shubh: { quality: "Best", auspicious: true, meaning: "Auspicious for marriages, ceremonies, education, and spiritual undertakings." },
  Labh: { quality: "Good", auspicious: true, meaning: "Favorable for business, investments, trade, and starting new ventures." },
  Char: { quality: "Neutral", auspicious: true, meaning: "Good for travel, movement, networking, and dynamic tasks." },
  Udveg: { quality: "Inauspicious", auspicious: false, meaning: "Can bring restlessness; avoid major launches, stick to routine or government work." },
  Rog: { quality: "Inauspicious", auspicious: false, meaning: "Low vitality window; avoid new beginnings, focus on rest and healing." },
  Kaal: { quality: "Inauspicious", auspicious: false, meaning: "Inauspicious for new ventures; suitable only for clearing old tasks." },
};

export function calculateChoghadiyas(sunrise: string, sunset: string, dayOfWeek: number) {
  const sr = parseTimeToMinutes(sunrise);
  let ss = parseTimeToMinutes(sunset);
  if (ss <= sr) ss += 720;
  const nextSr = sr + 1440;
  const daySlotLen = (ss - sr) / 8;
  const nightSlotLen = (nextSr - ss) / 8;
  const dow = ((dayOfWeek % 7) + 7) % 7;

  const day: ChoghadiyaSlot[] = Array.from({ length: 8 }, (_, i) => {
    const name = CHOGHADIYA_CYCLE[(DAY_START_IDX[dow] + i) % 7];
    const startMin = sr + i * daySlotLen;
    const endMin = sr + (i + 1) * daySlotLen;
    return {
      index: i + 1,
      name,
      ...CHOGHADIYA_META[name],
      startMin,
      endMin,
      start: formatMinutesToTime(startMin),
      end: formatMinutesToTime(endMin),
    };
  });

  const night: ChoghadiyaSlot[] = Array.from({ length: 8 }, (_, i) => {
    // Vedic night sequence steps +5 modulo 7 (equivalent to Chaldean order)
    const name = CHOGHADIYA_CYCLE[(NIGHT_START_IDX[dow] + i * 5) % 7];
    const startMin = ss + i * nightSlotLen;
    const endMin = ss + (i + 1) * nightSlotLen;
    return {
      index: i + 1,
      name,
      ...CHOGHADIYA_META[name],
      startMin,
      endMin,
      start: formatMinutesToTime(startMin),
      end: formatMinutesToTime(endMin),
    };
  });

  return { day, night };
}

const CHALDEAN_HORA_ORDER: HoraPlanet[] = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];
// Weekday rulers for Sunday (0) .. Saturday (6)
const WEEKDAY_HORA_START: Record<number, number> = {
  0: 0, // Sun
  1: 3, // Moon
  2: 6, // Mars
  3: 2, // Mercury
  4: 5, // Jupiter
  5: 1, // Venus
  6: 4, // Saturn
};

const HORA_META: Record<HoraPlanet, { quality: HoraSlot["quality"]; favorableFor: string }> = {
  Jupiter: { quality: "Auspicious", favorableFor: "Wisdom, finances, education, marriage talks, and spiritual initiations." },
  Venus: { quality: "Auspicious", favorableFor: "Romance, art, luxury purchases, agreements, and creative harmony." },
  Mercury: { quality: "Auspicious", favorableFor: "Business deals, writing, communication, accounting, and short travel." },
  Moon: { quality: "Auspicious", favorableFor: "Home matters, hospitality, gardening, and emotional conversations." },
  Sun: { quality: "Neutral", favorableFor: "Leadership, authority meetings, career visibility, and government work." },
  Mars: { quality: "Challenging", favorableFor: "Physical effort, decisive action, and clearing tough backlogs; avoid arguments." },
  Saturn: { quality: "Challenging", favorableFor: "Disciplined work, property maintenance, and long-term planning; avoid hasty launches." },
};

export function calculateHoras(sunrise: string, sunset: string, dayOfWeek: number) {
  const sr = parseTimeToMinutes(sunrise);
  let ss = parseTimeToMinutes(sunset);
  if (ss <= sr) ss += 720;
  const nextSr = sr + 1440;
  const dayLen = (ss - sr) / 12;
  const nightLen = (nextSr - ss) / 12;
  const dow = ((dayOfWeek % 7) + 7) % 7;
  const startIdx = WEEKDAY_HORA_START[dow] ?? 0;

  const day: HoraSlot[] = Array.from({ length: 12 }, (_, i) => {
    const planet = CHALDEAN_HORA_ORDER[(startIdx + i) % 7];
    const startMin = sr + i * dayLen;
    const endMin = sr + (i + 1) * dayLen;
    return {
      index: i + 1,
      planet,
      ...HORA_META[planet],
      startMin,
      endMin,
      start: formatMinutesToTime(startMin),
      end: formatMinutesToTime(endMin),
    };
  });

  const night: HoraSlot[] = Array.from({ length: 12 }, (_, i) => {
    const planet = CHALDEAN_HORA_ORDER[(startIdx + 12 + i) % 7];
    const startMin = ss + i * nightLen;
    const endMin = ss + (i + 1) * nightLen;
    return {
      index: i + 1,
      planet,
      ...HORA_META[planet],
      startMin,
      endMin,
      start: formatMinutesToTime(startMin),
      end: formatMinutesToTime(endMin),
    };
  });

  return { day, night };
}

// 1-indexed 8th-part slots for Sun(0)..Sat(6)
const RAHU_SEGMENT = [8, 2, 7, 5, 6, 4, 3];
const YAMA_SEGMENT = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_SEGMENT = [7, 6, 5, 4, 3, 2, 1];

export function calculateRahuKaal(sunrise: string, sunset: string, dayOfWeek: number) {
  const sr = parseTimeToMinutes(sunrise);
  let ss = parseTimeToMinutes(sunset);
  if (ss <= sr) ss += 720;
  const seg = (ss - sr) / 8;
  const dow = ((dayOfWeek % 7) + 7) % 7;

  const band = (segIdx: number) => {
    const s = sr + (segIdx - 1) * seg;
    const e = sr + segIdx * seg;
    const start = formatMinutesToTime(s);
    const end = formatMinutesToTime(e);
    return { start, end, range: `${start} – ${end}` };
  };

  const rahu = band(RAHU_SEGMENT[dow]);
  const yama = band(YAMA_SEGMENT[dow]);
  const gulika = band(GULIKA_SEGMENT[dow]);
  return {
    ...rahu,
    yamaStart: yama.start,
    yamaEnd: yama.end,
    yamaRange: yama.range,
    gulikaStart: gulika.start,
    gulikaEnd: gulika.end,
    gulikaRange: gulika.range,
  };
}

export function calculateAbhijitMuhurat(sunrise: string, sunset: string) {
  const sr = parseTimeToMinutes(sunrise);
  let ss = parseTimeToMinutes(sunset);
  if (ss <= sr) ss += 720;
  const muhurta = (ss - sr) / 15;
  // Abhijit is the 8th of 15 muhurtas of daytime
  const abhStart = sr + 7 * muhurta;
  const abhEnd = sr + 8 * muhurta;
  // Brahma Muhurat: 96 min to 48 min before sunrise
  const brahmaStart = sr - 96;
  const brahmaEnd = sr - 48;
  // Vijay Muhurat: 11th muhurta (approx afternoon)
  const vijayStart = sr + 10 * muhurta;
  const vijayEnd = sr + 11 * muhurta;

  const fmt = (s: number, e: number) => {
    const start = formatMinutesToTime(s);
    const end = formatMinutesToTime(e);
    return { start, end, range: `${start} – ${end}` };
  };

  const abhijit = fmt(abhStart, abhEnd);
  const brahma = fmt(brahmaStart, brahmaEnd);
  const vijay = fmt(vijayStart, vijayEnd);
  return {
    ...abhijit,
    brahmaStart: brahma.start,
    brahmaEnd: brahma.end,
    brahmaRange: brahma.range,
    vijayStart: vijay.start,
    vijayEnd: vijay.end,
    vijayRange: vijay.range,
  };
}
