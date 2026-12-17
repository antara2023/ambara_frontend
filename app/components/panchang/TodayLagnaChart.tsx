type PlanetEntry = { sign?: string; house?: number; degree?: number };

const HOUSE_POSITIONS: Record<number, { x: number; y: number }> = {
  1: { x: 200, y: 100 },
  2: { x: 100, y: 55 },
  3: { x: 52, y: 105 },
  4: { x: 105, y: 200 },
  5: { x: 52, y: 295 },
  6: { x: 100, y: 345 },
  7: { x: 200, y: 300 },
  8: { x: 300, y: 345 },
  9: { x: 348, y: 295 },
  10: { x: 295, y: 200 },
  11: { x: 348, y: 105 },
  12: { x: 300, y: 55 },
};

const PLANET_COLORS: Record<string, string> = {
  Asc: "#F3B94D",
  Su: "#FF9F43",
  Mo: "#44D7C7",
  Ma: "#FF6F9C",
  Me: "#2ECC71",
  Ju: "#F8D58E",
  Ve: "#E85D9E",
  Sa: "#8B7BFF",
  Ra: "#A78BFA",
  Ke: "#94A3B8",
};

const ORDER = ["Asc", "Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

export function TodayLagnaChart({
  planets,
  dateDisplay,
  cityLabel,
}: {
  planets?: Record<string, PlanetEntry> | null;
  dateDisplay?: string;
  cityLabel?: string;
}) {
  const byHouse: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) byHouse[h] = [];

  for (const code of ORDER) {
    const entry = planets?.[code];
    const house = entry?.house && entry.house >= 1 && entry.house <= 12 ? entry.house : code === "Asc" ? 1 : undefined;
    if (house) byHouse[house].push(code);
  }

  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="text-[0.68rem] font-extrabold uppercase tracking-wider text-gold">Live Lagna Chart</p>
          <p className="text-xs text-mist">
            {cityLabel ? `${cityLabel} · ` : ""}
            {dateDisplay || "Sidereal · Lahiri"}
          </p>
        </div>
        <span className="rounded-full border border-fg/10 bg-fg/5 px-2.5 py-0.5 text-[0.68rem] font-semibold text-mist">
          North Indian
        </span>
      </div>

      <svg
        viewBox="0 0 400 400"
        className="mx-auto w-full max-w-[320px] rounded-xl border border-gold/25 bg-ink/50"
        role="img"
        aria-label="Live North Indian Lagna Chart"
      >
        <rect x="8" y="8" width="384" height="384" rx="8" fill="none" stroke="rgba(243,185,77,0.45)" strokeWidth="2" />
        <line x1="8" y1="8" x2="392" y2="392" stroke="rgba(243,185,77,0.35)" strokeWidth="1.5" />
        <line x1="392" y1="8" x2="8" y2="392" stroke="rgba(243,185,77,0.35)" strokeWidth="1.5" />
        <polygon points="200,8 392,200 200,392 8,200" fill="none" stroke="rgba(243,185,77,0.45)" strokeWidth="1.5" />

        {Object.entries(HOUSE_POSITIONS).map(([hStr, pos]) => {
          const h = Number(hStr);
          const list = byHouse[h] || [];
          return (
            <g key={h}>
              <text
                x={pos.x}
                y={pos.y - 16}
                textAnchor="middle"
                fontSize="10"
                fill="rgba(197,194,219,0.55)"
                fontWeight="600"
              >
                {h}
              </text>
              {list.length > 0 && (
                <text x={pos.x} y={pos.y + 4} textAnchor="middle" fontSize="12" fontWeight="700">
                  {list.map((code, idx) => (
                    <tspan key={code} fill={PLANET_COLORS[code] || "#F3B94D"}>
                      {idx > 0 ? " " : ""}
                      {code}
                    </tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
