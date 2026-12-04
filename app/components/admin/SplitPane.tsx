import { useCallback, useEffect, useRef, useState } from "react";

const MIN = 20;
const MAX = 80;
const clampPct = (n: number) => Math.min(MAX, Math.max(MIN, n));

/** Two panes side by side with a draggable divider (stacked on screens below `lg`, where there is no divider).
 *  Drag it, or focus it and use the arrow keys (Home/End jump to the limits, double-click resets to 50/50).
 *  The chosen width is remembered in this browser under `storageKey`. */
export function SplitPane({
  left,
  right,
  storageKey,
  leftLabel = "Left panel",
  rightLabel = "Right panel",
}: {
  left: React.ReactNode;
  right: React.ReactNode;
  storageKey: string;
  leftLabel?: string;
  rightLabel?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const saved = Number(localStorage.getItem(storageKey));
    if (saved) setPct(clampPct(saved));
  }, [storageKey]);

  const commit = useCallback(
    (n: number) => {
      const v = clampPct(n);
      setPct(v);
      try {
        localStorage.setItem(storageKey, String(Math.round(v * 10) / 10));
      } catch {
        /* private mode: the width just is not remembered */
      }
    },
    [storageKey],
  );

  const fromPointer = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r && r.width) commit(((clientX - r.left) / r.width) * 100);
  };

  return (
    <div
      ref={box}
      style={{ "--split": `${pct}%` } as React.CSSProperties}
      className={`grid gap-4 lg:gap-0 lg:grid-cols-[var(--split)_1.25rem_minmax(0,1fr)] ${dragging ? "select-none" : ""}`}
    >
      <div className="min-w-0" aria-label={leftLabel}>
        {left}
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize ${leftLabel} and ${rightLabel}`}
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={Math.round(pct)}
        tabIndex={0}
        title="Drag to resize · double-click to reset"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
        }}
        onPointerMove={(e) => dragging && fromPointer(e.clientX)}
        onPointerUp={(e) => {
          e.currentTarget.releasePointerCapture(e.pointerId);
          setDragging(false);
        }}
        onPointerCancel={() => setDragging(false)}
        onDoubleClick={() => commit(50)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === "ArrowLeft") commit(pct - step);
          else if (e.key === "ArrowRight") commit(pct + step);
          else if (e.key === "Home") commit(MIN);
          else if (e.key === "End") commit(MAX);
          else return;
          e.preventDefault();
        }}
        className="group relative hidden cursor-col-resize touch-none items-center justify-center outline-none lg:flex"
      >
        <span className={`h-16 w-1.5 rounded-full transition-colors group-hover:bg-gold/70 group-focus-visible:bg-gold ${dragging ? "bg-gold" : "bg-fg/20"}`} />
      </div>

      <div className="min-w-0" aria-label={rightLabel}>
        {right}
      </div>
    </div>
  );
}
