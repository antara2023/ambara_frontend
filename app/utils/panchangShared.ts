export const POPULAR_CITIES = [
  { slug: "new-delhi", name: "New Delhi" },
  { slug: "mumbai", name: "Mumbai" },
  { slug: "bengaluru", name: "Bengaluru" },
  { slug: "hyderabad", name: "Hyderabad" },
  { slug: "chennai", name: "Chennai" },
  { slug: "kolkata", name: "Kolkata" },
  { slug: "jaipur", name: "Jaipur" },
  { slug: "pune", name: "Pune" },
  { slug: "ahmedabad", name: "Ahmedabad" },
  { slug: "varanasi", name: "Varanasi" },
  { slug: "ayodhya", name: "Ayodhya" },
  { slug: "ujjain", name: "Ujjain" },
] as const;

export const MONTH_SLUGS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
] as const;

export function getIstDate(offsetDays = 0): Date {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 3600_000 + now.getTimezoneOffset() * 60_000;
  const d = new Date(istMs);
  if (offsetDays !== 0) d.setDate(d.getDate() + offsetDays);
  return d;
}

export function formatDdMmYyyy(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatIsoDate(d: Date): string {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

export function parseIsoToDate(iso?: string | null): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
