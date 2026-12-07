import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "~/lib/lang";

const MIN_YEAR = 1900;
const pad = (n: number) => String(n).padStart(2, "0");
/** Calendar days only: strip the time so comparisons never depend on the hour. */
const day = (y: number, m: number, d: number) => new Date(y, m, d);
const startOfToday = () => {
  const n = new Date();
  return day(n.getFullYear(), n.getMonth(), n.getDate());
};
const sameDay = (a: Date, b: Date) => a.getTime() === b.getTime();
const toDob = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromDob = (dob: string): Date | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob);
  if (!m) return null;
  const d = day(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getFullYear() === Number(m[3]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[1]) ? d : null;
};

const TEXT = {
  en: { pick: "Select date", today: "Today", clear: "Clear", prev: "Previous month", next: "Next month", month: "Month", year: "Year", dialog: "Choose date of birth" },
  hi: { pick: "तिथि चुनें", today: "आज", clear: "साफ़ करें", prev: "पिछला महीना", next: "अगला महीना", month: "महीना", year: "वर्ष", dialog: "जन्म तिथि चुनें" },
} as const;

/** Themed calendar for the date of birth. The value is DD/MM/YYYY (what the API and the URL use), so it is a drop-in
 *  replacement for <input type="date">. Pick the month and year from the lists (birth dates are often decades back),
 *  then the day. Keyboard: arrows move by day/week, PageUp/PageDown by month, Home/End within the week, Esc closes. */
export function DatePicker({
  id,
  value,
  onChange,
  invalid,
  describedBy,
  placeholder,
  className = "",
}: {
  id: string;
  value: string;
  onChange: (dob: string) => void;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  className?: string;
}) {
  const lang = useLang();
  const tx = TEXT[lang];
  const locale = lang === "hi" ? "hi-IN" : "en-IN";
  const popId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  const today = startOfToday();
  const min = day(MIN_YEAR, 0, 1);
  const selected = fromDob(value);
  const clamp = useCallback((d: Date) => (d < min ? min : d > today ? today : d), [min.getTime(), today.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<Date>(() => clamp(selected ?? today));
  // Position of the popup on screen (it is drawn in a portal so no parent card can clip it)
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const [host, setHost] = useState<Element | null>(null);

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) trigger.current?.focus();
  };
  const openPicker = () => {
    setFocus(clamp(selected ?? today));
    moveFocus.current = true;
    setOpen(true);
  };
  const choose = (d: Date) => {
    onChange(toDob(d));
    close();
  };

  // Close on an outside click
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !pop.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [open]);

  // Place the popup under the field, flipping above it or to the right edge when there is no room.
  // It is portalled into the nearest ".pop" theme root (or the body) so it is never clipped by a card or scroll area.
  const reposition = useCallback(() => {
    if (!pop.current || !trigger.current) return;
    const p = pop.current.getBoundingClientRect();
    const r = trigger.current.getBoundingClientRect();
    const gap = 6;
    const roomBelow = window.innerHeight - r.bottom;
    const up = p.height + gap > roomBelow && r.top > roomBelow;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - p.width - 8));
    const top = up ? Math.max(8, r.top - p.height - gap) : r.bottom + gap;
    setPos({ top, left, up });
  }, []);

  useLayoutEffect(() => {
    if (!open) return setPos(null);
    setHost(root.current?.closest(".pop") ?? document.body);
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !host) return;
    reposition();
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, host, reposition]);

  // Move keyboard focus onto the active day (when opening and after arrow keys)
  useEffect(() => {
    if (!open || !moveFocus.current) return;
    moveFocus.current = false;
    pop.current?.querySelector<HTMLButtonElement>(`[data-day="${key(focus)}"]`)?.focus();
  }, [open, focus]);

  const y = focus.getFullYear();
  const m = focus.getMonth();

  // Always six weeks so the popup keeps the same height while you change months
  const cells = useMemo(() => {
    const first = day(y, m, 1);
    return Array.from({ length: 42 }, (_, i) => day(y, m, 1 - first.getDay() + i));
  }, [y, m]);

  const monthNames = useMemo(() => Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(locale, { month: "long" }).format(day(2023, i, 1))), [locale]);
  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: "short" }).format(day(2023, 0, 1 + i))).map((w) => (lang === "en" ? w.slice(0, 2) : w)),
    [locale, lang],
  );
  const years = useMemo(() => Array.from({ length: today.getFullYear() - MIN_YEAR + 1 }, (_, i) => today.getFullYear() - i), [today.getFullYear()]); // eslint-disable-line react-hooks/exhaustive-deps

  const shiftMonth = (delta: number) => {
    const t = day(y, m + delta, 1);
    const last = day(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    setFocus(clamp(day(t.getFullYear(), t.getMonth(), Math.min(focus.getDate(), last))));
  };
  const setYM = (ny: number, nm: number) => {
    const last = day(ny, nm + 1, 0).getDate();
    setFocus(clamp(day(ny, nm, Math.min(focus.getDate(), last))));
  };
  const canPrev = day(y, m, 1) > min;
  const canNext = day(y, m + 1, 1) <= today;

  const onGridKey = (e: React.KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: Date | null = null;
    if (e.key in step) next = day(y, m, focus.getDate() + step[e.key]);
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const t = day(y, m + (e.key === "PageUp" ? -1 : 1), 1);
      next = day(t.getFullYear(), t.getMonth(), Math.min(focus.getDate(), day(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
    } else if (e.key === "Home") next = day(y, m, focus.getDate() - focus.getDay());
    else if (e.key === "End") next = day(y, m, focus.getDate() + (6 - focus.getDay()));
    if (!next) return;
    e.preventDefault();
    moveFocus.current = true;
    setFocus(clamp(next));
  };

  const label = selected ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(selected) : "";

  return (
    <div ref={root} className={`relative ${className}`} onKeyDown={(e) => open && e.key === "Escape" && (e.stopPropagation(), close())}>
      <button
        ref={trigger}
        id={id}
        type="button"
        className="field flex items-center justify-between gap-2 text-left"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <span className={`truncate ${label ? "" : "text-haze"}`}>{label || placeholder || tx.pick}</span>
        <CalendarDays size={17} className="shrink-0 text-haze" aria-hidden />
      </button>

      {host &&
        createPortal(
      <AnimatePresence>
        {open && (
          <motion.div
            ref={pop}
            id={popId}
            role="dialog"
            aria-label={tx.dialog}
            style={{ position: "fixed", top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? "visible" : "hidden" }}
            initial={{ opacity: 0, y: pos?.up ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: pos ? 1 : 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="z-[100] w-[21rem] max-w-[calc(100vw-1rem)] rounded-2xl border border-fg/10 bg-night p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center gap-1.5">
              <button type="button" onClick={() => shiftMonth(-1)} disabled={!canPrev} aria-label={tx.prev} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mist transition hover:bg-fg/10 hover:text-star disabled:opacity-30 disabled:hover:bg-transparent">
                <ChevronLeft size={18} />
              </button>
              <select aria-label={tx.month} value={m} onChange={(e) => setYM(y, Number(e.target.value))} className="field min-w-0 flex-1 !rounded-lg !py-1.5 !pl-2.5 !pr-0 text-sm font-semibold">
                {monthNames.map((n, i) => (
                  <option key={n} value={i} disabled={day(y, i + 1, 0) < min || day(y, i, 1) > today}>
                    {n}
                  </option>
                ))}
              </select>
              <select aria-label={tx.year} value={y} onChange={(e) => setYM(Number(e.target.value), m)} className="field !w-[5.6rem] shrink-0 !rounded-lg !py-1.5 !pl-2.5 !pr-0 text-sm font-semibold">
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => shiftMonth(1)} disabled={!canNext} aria-label={tx.next} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mist transition hover:bg-fg/10 hover:text-star disabled:opacity-30 disabled:hover:bg-transparent">
                <ChevronRight size={18} />
              </button>
            </div>

            <div role="grid" aria-label={`${monthNames[m]} ${y}`} onKeyDown={onGridKey}>
              <div role="row" className="grid grid-cols-7">
                {weekdays.map((w, i) => (
                  <span key={i} role="columnheader" className="py-1.5 text-center text-[0.7rem] font-semibold uppercase tracking-wide text-haze">
                    {w}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map((d) => {
                  const inMonth = d.getMonth() === m;
                  const disabled = d < min || d > today;
                  const isSel = !!selected && sameDay(d, selected);
                  const isToday = sameDay(d, today);
                  const isFocus = sameDay(d, focus);
                  return (
                    <button
                      key={key(d)}
                      type="button"
                      role="gridcell"
                      data-day={key(d)}
                      tabIndex={isFocus ? 0 : -1}
                      disabled={disabled}
                      aria-selected={isSel}
                      aria-current={isToday ? "date" : undefined}
                      aria-label={new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(d)}
                      onClick={() => choose(d)}
                      className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-25 ${
                        isSel
                          ? "bg-gradient-to-br from-gold-soft to-gold font-bold text-on-gold"
                          : `hover:bg-gold/15 ${inMonth ? "text-star" : "text-haze/60"} ${isToday ? "ring-1 ring-gold/70" : ""}`
                      }`}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-fg/10 pt-2 text-sm font-semibold">
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  close();
                }}
                className="rounded-lg px-2.5 py-1 text-mist transition hover:bg-fg/10 hover:text-star"
              >
                {tx.clear}
              </button>
              <button type="button" onClick={() => choose(today)} className="rounded-lg px-2.5 py-1 text-gold transition hover:bg-gold/10">
                {tx.today}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
          host,
        )}
    </div>
  );
}
