import type { CustomField } from "~/lib/types";
import { useT } from "~/lib/i18n";
import { Field } from "./Field";
import { PlaceInput } from "./PlaceInput";

/** One admin-defined question: text, number or dropdown. A text question named like "returnCity" gets place search. */
export function QuestionField({
  f,
  value,
  onChange,
  error,
  idPrefix = "",
  className = "",
}: {
  f: CustomField;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  idPrefix?: string;
  className?: string;
}) {
  const t = useT();
  return (
    <Field id={`${idPrefix}q-${f.name}`} label={f.label || "…"} error={error} className={className}>
      {(a) =>
        f.type === "text" && /City$/.test(f.name) ? (
          <PlaceInput id={a.id} value={value} invalid={a["aria-invalid"]} describedBy={a["aria-describedby"]} onChange={onChange} />
        ) : f.type === "select" && f.options?.length ? (
          <select {...a} className="field" value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="" disabled>
              {t("select")} {f.label}
            </option>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...a}
            className="field"
            type={f.type === "number" ? "number" : "text"}
            inputMode={f.type === "number" ? "numeric" : undefined}
            maxLength={500}
            placeholder={f.placeholder || ""}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      }
    </Field>
  );
}
