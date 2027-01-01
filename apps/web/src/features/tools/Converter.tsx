import {
  convert,
  displayNumber,
  findUnit,
  parseNumber,
  UNIT_CATEGORIES,
} from "@mipafolio/engine";
import { useState } from "react";
import { useData } from "../../state/stores.js";

export function Converter() {
  const style = useData((s) => s.settings.numberStyle);
  const [categoryId, setCategory] = useState("volume");
  const category =
    UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0]!;
  const [from, setFrom] = useState("cm3");
  const [to, setTo] = useState("L");
  const [text, setText] = useState("180000");

  const parsed = text.trim() === "" ? null : parseNumber(text, style);
  const source = findUnit(category.id, from);
  const target = findUnit(category.id, to);
  const result =
    parsed?.ok && source && target
      ? displayNumber(convert(parsed.value, source, target), style)
      : null;

  const pick = (id: string) => {
    const next = UNIT_CATEGORIES.find((c) => c.id === id)!;
    setCategory(id);
    setFrom(next.units[0]!.id);
    setTo(next.units[1]!.id);
  };
  const unitSelect = (
    label: string,
    value: string,
    set: (v: string) => void,
  ) => (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {category.units.map((unit) => (
        <option key={unit.id} value={unit.id}>
          {unit.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="converter">
      <label>
        Jenis besaran
        <select value={categoryId} onChange={(e) => pick(e.target.value)}>
          {UNIT_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <div className="field-row">
        <input
          aria-label="Nilai"
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {unitSelect("Dari satuan", from, setFrom)}
      </div>
      <button
        onClick={() => {
          setFrom(to);
          setTo(from);
        }}
      >
        ⇅ Tukar
      </button>
      <div className="field-row">
        <output aria-live="polite">
          {result
            ? `${result.approx ? "≈ " : ""}${result.text}`
            : parsed && !parsed.ok
              ? "Angka belum bisa dibaca"
              : "–"}
        </output>
        {unitSelect("Ke satuan", to, setTo)}
      </div>
    </div>
  );
}
