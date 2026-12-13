import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { useT } from "~/lib/i18n";

const STEPS = ["loading1", "loading2", "loading3", "loading4"] as const;
const STEP_MS = [2500, 3500, 5000];

const SPECKS = [
  [8, 14, 2, 0], [18, 72, 1.5, 1.2], [27, 38, 2.5, 0.6], [36, 88, 1.5, 2.1], [44, 9, 2, 1.7], [55, 62, 1.5, 0.3],
  [63, 26, 2, 2.4], [71, 81, 2.5, 0.9], [79, 47, 1.5, 1.5], [88, 17, 2, 0.4], [92, 66, 1.5, 2.8], [14, 52, 1.5, 3.1],
  [49, 93, 2, 1.1], [85, 92, 1.5, 2.2], [5, 85, 2, 1.9], [33, 4, 1.5, 2.6],
] as const;

/** Shown while the reading is prepared: planets circling a sun, and the steps the server is working through. */
export function LoadingOrbit({ steps = STEPS }: { steps?: readonly (typeof STEPS)[number][] }) {
  const t = useT();
  const [at, setAt] = useState(0);
  const last = steps.length - 1;

  useEffect(() => {
    if (at >= last) return;
    const id = setTimeout(() => setAt((a) => a + 1), STEP_MS[at] ?? 5000);
    return () => clearTimeout(id);
  }, [at, last]);

  const progress = Math.min(((at + 0.6) / steps.length) * 100, 94);

  return (
    <div
      className="panel relative isolate flex min-h-[calc(100svh-12rem)] flex-col items-center justify-center overflow-hidden px-6 py-12 text-center sm:px-10 lg:flex-row lg:gap-16 lg:py-16 lg:text-left"
      role="status"
      aria-live="polite"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-[38%] h-[46rem] w-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(243,185,77,0.16),rgba(139,123,255,0.07)_45%,transparent_70%)] lg:left-[32%] lg:top-1/2" />
        {SPECKS.map(([top, left, size, delay], i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-fg"
            style={{ top: `${top}%`, left: `${left}%`, width: size, height: size }}
            animate={{ opacity: [0.1, 0.7, 0.1] }}
            transition={{ repeat: Infinity, duration: 3.2, delay, ease: "easeInOut" }}
          />
        ))}
      </div>

      <OrbitSystem className="h-[min(78vw,22rem)] w-[min(78vw,22rem)] shrink-0 sm:h-[26rem] sm:w-[26rem] lg:h-[30rem] lg:w-[30rem]" />

      <div className="mt-10 flex w-full max-w-md flex-col items-center lg:mt-0 lg:items-start">
        <p className="eyebrow mb-3">{t("loadingNote")}</p>
        <div className="flex min-h-[4.5rem] items-center sm:min-h-[5rem]">
          <AnimatePresence mode="wait">
            <motion.p
              key={at}
              initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="text-balance font-display text-3xl font-semibold leading-tight text-star sm:text-4xl"
            >
              {t(steps[at])}…
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-fg/10">
          <motion.div
            className="relative h-full rounded-full bg-gradient-to-r from-[#8b7bff] via-[#f3b94d] to-[#ff7c5c]"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.span
              className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/60 to-transparent"
              animate={{ left: ["-4rem", "100%"] }}
              transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
            />
          </motion.div>
        </div>

        <ol className="mt-8 flex w-full flex-col gap-3.5 text-left text-base">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 transition-colors duration-500 ${i < at ? "text-mist" : i === at ? "font-semibold text-star" : "text-haze/60"}`}>
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-all duration-500 ${i < at ? "border-lagoon bg-lagoon/20 text-lagoon" : i === at ? "border-gold shadow-[0_0_16px_rgba(243,185,77,0.45)]" : "border-fg/15"}`}>
                {i < at ? <Check size={14} strokeWidth={3} /> : i === at ? <span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> : null}
              </span>
              {t(s)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const ORBIT_PLANETS = [
  { inset: "0%", dur: 9, size: 4.5, color: "#8b7bff", rest: 50 },
  { inset: "14%", dur: 5.6, size: 4, color: "#44d7c7", rest: 150 },
  { inset: "26%", dur: 3.4, size: 3.4, color: "#ff6f9c", delay: -1.5, rest: 235 },
  { inset: "0%", dur: 14, size: 2.6, color: "#f8d58e", delay: -6, rest: 320 },
];

/**
 * Sun, two orbits and three planets. They revolve while a reading loads; with `still` the same picture is shown at
 * rest (error states), the planets parked apart on their orbits.
 */
export function OrbitSystem({ still = false, className = "h-44 w-44" }: { still?: boolean; className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden={still || undefined}>
      <div className="absolute inset-0 rounded-full border border-fg/10" />
      <div className="absolute inset-[14%] rounded-full border border-dashed border-fg/10" />
      <div className="absolute inset-[26%] rounded-full border border-fg/[0.07]" />
      {!still && (
        <motion.div
          className="absolute inset-[30%] rounded-full bg-[radial-gradient(circle,rgba(243,185,77,0.35),transparent_70%)]"
          animate={{ scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        />
      )}
      <div className="absolute inset-[38%] rounded-full bg-gradient-to-br from-[#f8d58e] via-[#f3b94d] to-[#ff7c5c] shadow-[0_0_60px_rgba(243,185,77,0.6)]" />
      {ORBIT_PLANETS.map((p, i) => {
        const planet = (
          <span
            className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ width: `${p.size}%`, aspectRatio: "1", minWidth: 6, background: p.color, boxShadow: `0 0 18px ${p.color}` }}
          />
        );
        return still ? (
          <div key={i} className="absolute" style={{ inset: p.inset, transform: `rotate(${p.rest}deg)` }}>
            {planet}
          </div>
        ) : (
          <motion.div
            key={i}
            className="absolute"
            style={{ inset: p.inset }}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, ease: "linear", duration: p.dur, delay: p.delay ?? 0 }}
          >
            {planet}
          </motion.div>
        );
      })}
    </div>
  );
}
