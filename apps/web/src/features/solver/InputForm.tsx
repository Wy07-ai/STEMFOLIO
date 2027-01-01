import { parseNumber } from "@mipafolio/engine";
import type {
  InputSpec,
  NumberStyle,
  ValidationIssue,
} from "@mipafolio/engine-types";
import type { FormEvent } from "react";

interface Props {
  inputs: InputSpec[];
  values: Record<string, string>;
  issues: ValidationIssue[];
  numberStyle: NumberStyle;
  onChange(key: string, value: string): void;
  onSubmit(): void;
  onReset(): void;
}

export function errorText(issue: ValidationIssue, label: string): string {
  const pesan: Record<string, string> = {
    "E-EMPTY": `Kolom “${label}” masih kosong. Isi nilainya dulu, ya.`,
    "E-PARSE": `Isi kolom “${label}” belum bisa dibaca. Coba 12, 2,5, atau 3/4.`,
    "E-TOO-LONG": `Angka pada “${label}” terlalu panjang.`,
    "E-UNIT-DIM": `Satuan pada “${label}” tidak cocok.`,
    "E-RANGE-EXCL": `“${label}” harus lebih besar dari 0.`,
    "E-RANGE-MIN": `“${label}” tidak boleh kurang dari 0.`,
    "E-RANGE-MAX": `“${label}” tidak boleh lebih dari 1 (bak penuh).`,
  };
  return pesan[issue.code] ?? `“${label}” perlu diperiksa.`;
}

/** Form dibangun dari `InputSpec` skenario, bukan ditulis per skenario. */
export function InputForm(props: Props) {
  const { inputs, values, issues, numberStyle } = props;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    props.onSubmit();
  };

  return (
    <form className="solver-form" onSubmit={submit} noValidate>
      {inputs.map((spec, index) => {
        const value = values[spec.key] ?? "";
        const issue = issues.find((i) => i.field === spec.key);
        const id = `input-${spec.key}`;
        const readable =
          value.trim() === "" || spec.kind === "choice" || spec.kind === "list"
            ? null
            : parseNumber(value, numberStyle);
        return (
          <div className="field" key={spec.key}>
            <label htmlFor={id}>{spec.label}</label>
            <div className="field-row">
              {spec.kind === "choice" ? (
                <select
                  id={id}
                  value={value}
                  onChange={(e) => props.onChange(spec.key, e.target.value)}
                >
                  {spec.choices.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={id}
                  data-first={index === 0 || undefined}
                  value={value}
                  inputMode={
                    spec.kind === "fraction" || spec.kind === "percent"
                      ? "text"
                      : "decimal"
                  }
                  autoComplete="off"
                  aria-invalid={issue !== undefined}
                  aria-describedby={`${id}-hint`}
                  onChange={(e) => props.onChange(spec.key, e.target.value)}
                />
              )}
              {spec.unit && (
                <select
                  aria-label={`Satuan ${spec.label}`}
                  value={values[`${spec.key}.unit`] ?? spec.unit.default}
                  onChange={(e) =>
                    props.onChange(`${spec.key}.unit`, e.target.value)
                  }
                >
                  {spec.unit.allowed.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              )}
            </div>
            <p id={`${id}-hint`} className={issue ? "error" : "hint"}>
              {issue
                ? `✕ ${errorText(issue, spec.label)}`
                : readable?.ok
                  ? readable.readout
                  : (spec.helper ?? "\u00a0")}
            </p>
          </div>
        );
      })}
      <div className="actions">
        <button type="submit" className="primary">
          Hitung
        </button>
        <button type="button" onClick={props.onReset}>
          Atur ulang
        </button>
      </div>
    </form>
  );
}
