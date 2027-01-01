import { displayNumber, evaluate } from "@mipafolio/engine";
import type { Rat } from "@mipafolio/engine-types";
import { useState, type KeyboardEvent } from "react";
import { useData } from "../../state/stores.js";

const KEYS = [
  "(",
  ")",
  "%",
  "⌫",
  "7",
  "8",
  "9",
  "÷",
  "4",
  "5",
  "6",
  "×",
  "1",
  "2",
  "3",
  "−",
  "0",
  ",",
  "^",
  "+",
];
const ERRORS: Record<string, string> = {
  "E-EMPTY": "Tulis hitungannya dulu.",
  "E-PARSE": "Hitungan belum lengkap atau tidak dikenali.",
  "E-DIV-ZERO": "Pembagian dengan nol tidak terdefinisi.",
  "E-TOO-LONG": "Angkanya terlalu besar.",
  "E-POW": "Pangkat harus bilangan bulat (maksimal 1.000).",
};

// Disimpan di luar komponen supaya tetap ada saat panel ditutup atau pindah halaman.
let memory: { expr: string; ans: Rat | null } = { expr: "", ans: null };

export function Calculator() {
  const { settings, history, addHistory, clearHistory } = useData();
  const [expr, setExpr] = useState(memory.expr);
  const [output, setOutput] = useState("");
  const edit = (next: string) => {
    memory = { ...memory, expr: next };
    setExpr(next);
    setOutput("");
  };

  const run = () => {
    const result = evaluate(expr, memory.ans);
    if (!result.ok) return setOutput(ERRORS[result.code] ?? "Galat.");
    memory.ans = result.value;
    const shown = displayNumber(result.value, settings.numberStyle);
    const fraction =
      result.value.d === 1n ? "" : ` = ${result.value.n}/${result.value.d}`;
    const exact = result.value.d === 1n || fraction.length > 30 ? "" : fraction;
    setOutput(`${shown.approx ? "≈" : "="} ${shown.text}${exact}`);
    addHistory({ expr, result: shown.text });
  };

  const press = (key: string) =>
    key === "⌫" ? edit(expr.slice(0, -1)) : edit(expr + key);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    const inField = target.tagName === "INPUT";
    if (
      event.key === "Enter" &&
      (inField || target.dataset.keypad !== undefined)
    ) {
      event.preventDefault();
      run();
    } else if (!inField) {
      if (/^[0-9+\-*/^()%.,]$/.test(event.key)) {
        event.preventDefault();
        press(event.key);
      } else if (event.key === "Backspace") press("⌫");
      else if (event.key === "Delete" || event.key.toLowerCase() === "c")
        edit("");
    }
  };

  return (
    <div
      className="calculator"
      data-scope="calculator"
      data-keypad=""
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <input
        aria-label="Ekspresi"
        value={expr}
        onChange={(e) => edit(e.target.value)}
        placeholder="mis. 3/4 × 240"
      />
      <output aria-live="polite">{output || "\u00a0"}</output>
      <div className="keypad">
        {KEYS.map((key) => (
          <button
            key={key}
            data-keypad=""
            onClick={() => press(key)}
            aria-label={key === "⌫" ? "Hapus satu" : key}
          >
            {key}
          </button>
        ))}
        <button onClick={() => edit("")}>C</button>
        <button onClick={() => press("ANS")}>ANS</button>
        <button className="primary equals" onClick={run}>
          =
        </button>
      </div>
      {history.length > 0 && (
        <details>
          <summary>Riwayat ({history.length})</summary>
          <ul className="history">
            {history.slice(0, 20).map((item, index) => (
              <li key={index}>
                <button onClick={() => edit(item.expr)}>
                  {item.expr} = {item.result}
                </button>
              </li>
            ))}
          </ul>
          <button onClick={clearHistory}>Hapus riwayat</button>
        </details>
      )}
    </div>
  );
}
