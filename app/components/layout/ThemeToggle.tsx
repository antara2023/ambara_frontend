import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useT } from "~/lib/i18n";

type Theme = "dark" | "light";
export const THEME_KEY = "ambara:theme";

/**
 * Runs in <head> before the page paints, so a saved light theme never flashes dark first. Dark is the default.
 * Kept as a string so it can be inlined.
 */
export const themeBootScript = `(function(){try{if(localStorage.getItem("${THEME_KEY}")==="light"){document.documentElement.setAttribute("data-theme","light");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#f5f3fb")}}catch(e){}})();`;

const apply = (theme: Theme) => {
  const root = document.documentElement;
  if (theme === "light") root.setAttribute("data-theme", "light");
  else root.removeAttribute("data-theme");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f5f3fb" : "#070a1c");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
};

/**
 * Changes the theme with the new colours spreading in a circle from (x, y) until they cover the whole page (View
 * Transitions API; the animation is in app.css). Browsers without it, and visitors who ask for reduced motion, switch at once.
 * `run` counts switches so that a quick second click is not cut short when the first one finishes.
 */
function reveal(x: number, y: number, run: { current: number }, update: () => void) {
  const root = document.documentElement;
  if (typeof document.startViewTransition !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  // The circle must reach the farthest corner of the screen
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  root.style.setProperty("--theme-x", `${x}px`);
  root.style.setProperty("--theme-y", `${y}px`);
  root.style.setProperty("--theme-r", `${Math.ceil(radius)}px`);
  root.classList.add("theme-switching");
  const id = ++run.current;
  const done = () => {
    if (id === run.current) root.classList.remove("theme-switching");
  };
  // flushSync: the page (and this button's icon state) must already be updated when the "after" picture is taken
  document.startViewTransition(() => flushSync(update)).finished.then(done, done);
}

export function ThemeToggle() {
  const t = useT();
  // Server render and first client render agree on "dark"; the real value is read after mount
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
  }, []);
  const run = useRef(0);

  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? t("themeLight") : t("themeDark");

  return (
    <button
      type="button"
      onClick={(e) => {
        // From the centre of the button (also right for keyboard presses, which have no pointer position)
        const box = e.currentTarget.getBoundingClientRect();
        reveal(box.left + box.width / 2, box.top + box.height / 2, run, () => {
          apply(next);
          setTheme(next);
        });
      }}
      className="btn-ghost relative !h-10 !w-10 overflow-hidden !p-0"
      aria-label={label}
      title={label}
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={theme}
          initial={{ y: 14, opacity: 0, rotate: -40 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: -14, opacity: 0, rotate: 40 }}
          transition={{ duration: 0.25 }}
          className="grid place-items-center"
        >
          {theme === "dark" ? <Moon size={17} /> : <Sun size={17} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
