export type CityDef = {
  key: string;
  label: string;
  labelHi: string;
  lat: number;
  lon: number;
};

export const CITIES: CityDef[] = [
  { key: "delhi", label: "New Delhi", labelHi: "नई दिल्ली", lat: 28.6139, lon: 77.209 },
  { key: "mumbai", label: "Mumbai", labelHi: "मुंबई", lat: 19.076, lon: 72.8777 },
  { key: "bengaluru", label: "Bengaluru", labelHi: "बेंगलुरु", lat: 12.9716, lon: 77.5946 },
  { key: "kolkata", label: "Kolkata", labelHi: "कोलकाता", lat: 22.5726, lon: 88.3639 },
  { key: "chennai", label: "Chennai", labelHi: "चेन्नई", lat: 13.0827, lon: 80.2707 },
  { key: "hyderabad", label: "Hyderabad", labelHi: "हैदराबाद", lat: 17.385, lon: 78.4867 },
  { key: "jaipur", label: "Jaipur", labelHi: "जयपुर", lat: 26.9124, lon: 75.7873 },
  { key: "varanasi", label: "Varanasi", labelHi: "वाराणसी", lat: 25.3176, lon: 82.9739 },
];

const toMinutes = (h: number, m: number) => h * 60 + m;

function fmtTime(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${ampm}`;
}

function fmtWindow(startMin: number, endMin: number): string {
  return `${fmtTime(startMin)} – ${fmtTime(endMin)}`;
}

// Rahu Kaal, Yamaganda, Gulika 1/8th daylight slots by weekday (0=Sun..6=Sat)
const RAHU_SLOT = [7, 1, 6, 4, 5, 3, 2];
const YAMA_SLOT = [4, 3, 2, 1, 0, 6, 5];
const GULIKA_SLOT = [6, 5, 4, 3, 2, 1, 0];

export type CityTimings = {
  city: CityDef;
  sunrise: string;
  sunset: string;
  rahuKaal: string;
  yamaganda: string;
  gulika: string;
  abhijit: string;
  vijayMuhurat: string;
  luckyTimeForSign: (signIndex: number) => string;
};

export function getCityTimings(cityKey: string, date: Date): CityTimings {
  const city = CITIES.find((c) => c.key === cityKey) || CITIES[0];
  // Approximate IST sunrise/sunset using longitude offset from 82.5°E + seasonal shift
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000);
  const seasonalMin = Math.round(32 * Math.sin(((dayOfYear - 80) / 365) * 2 * Math.PI));
  const lonOffsetMin = Math.round((82.5 - city.lon) * 4);

  const sunriseMin = toMinutes(6, 12) + lonOffsetMin - seasonalMin;
  const sunsetMin = toMinutes(18, 12) + lonOffsetMin + seasonalMin;
  const dayLen = sunsetMin - sunriseMin;
  const part = dayLen / 8;
  const dow = date.getDay();

  const rahuStart = sunriseMin + RAHU_SLOT[dow] * part;
  const yamaStart = sunriseMin + YAMA_SLOT[dow] * part;
  const gulikaStart = sunriseMin + GULIKA_SLOT[dow] * part;

  const midday = sunriseMin + dayLen / 2;
  const abhijitStart = midday - 24;
  const abhijitEnd = midday + 24;
  const vijayStart = sunriseMin + (dayLen * 11) / 15;
  const vijayEnd = vijayStart + 48;

  const inauspicious = [
    [rahuStart, rahuStart + part],
    [yamaStart, yamaStart + part],
    [gulikaStart, gulikaStart + part],
  ];

  const luckyTimeForSign = (signIndex: number) => {
    // Pick a 1-hour daytime hora slot that avoids Rahu, Yamaganda, and Gulika
    const hora = dayLen / 12;
    for (let offset = 0; offset < 12; offset++) {
      const slot = (signIndex + offset) % 12;
      const s = sunriseMin + slot * hora;
      const e = s + hora;
      const overlaps = inauspicious.some(([bs, be]) => s < be && e > bs);
      if (!overlaps) return fmtWindow(s, e);
    }
    return fmtWindow(abhijitStart, abhijitEnd);
  };

  return {
    city,
    sunrise: fmtTime(sunriseMin),
    sunset: fmtTime(sunsetMin),
    rahuKaal: fmtWindow(rahuStart, rahuStart + part),
    yamaganda: fmtWindow(yamaStart, yamaStart + part),
    gulika: fmtWindow(gulikaStart, gulikaStart + part),
    abhijit: fmtWindow(abhijitStart, abhijitEnd),
    vijayMuhurat: fmtWindow(vijayStart, vijayEnd),
    luckyTimeForSign,
  };
}
