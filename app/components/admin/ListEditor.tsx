import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

export function ListEditor<T>({ items, onChange, empty, addLabel, render }: { items: T[]; onChange: (v: T[]) => void; empty: T; addLabel: string; render: (item: T, update: (v: T) => void, i: number) => React.ReactNode }) {
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <div className="grid gap-4">
      <AnimatePresence initial={false}>
        {items.map((it, i) => (
          <motion.div key={i} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-haze">#{i + 1}</span>
              <div className="flex gap-1">
                <button className="btn-ghost !p-1.5" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                  <ArrowUp size={14} />
                </button>
                <button className="btn-ghost !p-1.5" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                  <ArrowDown size={14} />
                </button>
                <button className="btn-ghost !p-1.5 text-ember" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            {render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}
          </motion.div>
        ))}
      </AnimatePresence>
      <button className="btn-ghost justify-self-start" onClick={() => onChange([...items, { ...empty }])}>
        <Plus size={16} /> {addLabel}
      </button>
    </div>
  );
}
