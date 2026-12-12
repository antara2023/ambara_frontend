import { useState } from "react";
import { useLang } from "~/lib/lang";
import { openPicker } from "./BirthFields";

/** Used when the visitor does not know their birth time: 12:00 (noon), the usual astrological convention. */
export const UNKNOWN_TOB = "12:00";

const TEXT = {
  en: { unknown: "I don't know my birth time", pick: "Select time" },
  hi: { unknown: "मुझे जन्म का समय नहीं पता", pick: "समय चुनें" },
} as const;

/** Time of birth with a "don't know" option. When ticked, the time box is greyed out and the value becomes noon,
 *  so validation and the API keep working unchanged. */
export function TimeField({
  a,
  value,
  onChange,
}: {
  a: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string };
  value: string;
  onChange: (tob: string) => void;
}) {
  const tx = TEXT[useLang()];
  const [unknown, setUnknown] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <input
          {...a}
          type="time"
          className={`field cursor-pointer transition-opacity disabled:cursor-not-allowed disabled:opacity-40`}
          value={unknown ? "" : value}
          disabled={unknown}
          aria-disabled={unknown || undefined}
          onClick={openPicker}
          onChange={(e) => onChange(e.target.value.slice(0, 5))}
        />
        {/* Phones show an empty time box as blank, so give it a hint (shown on touch screens only, see app.css) */}
        {!value && !unknown && (
          <span aria-hidden className="time-hint">
            {tx.pick}
          </span>
        )}
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-mist select-none">
        <input
          type="checkbox"
          className="h-4 w-4 cursor-pointer accent-[var(--color-gold)]"
          checked={unknown}
          onChange={(e) => {
            setUnknown(e.target.checked);
            onChange(e.target.checked ? UNKNOWN_TOB : "");
          }}
        />
        {tx.unknown}
      </label>
    </div>
  );
}
