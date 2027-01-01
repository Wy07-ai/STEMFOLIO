import type {
  NoteBlock,
  NoteDocument,
  NoteMethodBlock,
  NoteStepBlock,
} from "@mipafolio/engine-types";
import type { CSSProperties } from "react";
import type { Settings } from "../../storage/schema.js";
import { Tex } from "../../ui/Tex.js";

interface Props {
  note: NoteDocument;
  settings: Pick<Settings, "altMethods" | "stepNumbering">;
  methodIndex: number;
  onMethod(index: number): void;
  instant: boolean;
}

/** Hanya merender NoteDocument; tidak menghitung apa pun. */
export function NoteRenderer({
  note,
  settings,
  methodIndex,
  onMethod,
  instant,
}: Props) {
  const methods = note.blocks.filter(
    (b): b is NoteMethodBlock => b.kind === "method",
  );
  const active = methods[Math.min(methodIndex, methods.length - 1)];
  const showAll = settings.altMethods === "semua";
  let order = 0;
  const animated = (): CSSProperties => ({ "--i": order++ }) as CSSProperties;

  const step = (item: NoteStepBlock) => (
    <li key={item.n} className="note-step" style={animated()}>
      <span className="step-number" aria-hidden="true">
        {settings.stepNumbering === "tanpa"
          ? "•"
          : settings.stepNumbering === "huruf"
            ? `${String.fromCharCode(96 + item.n)}.`
            : `${item.n}.`}
      </span>
      <div>
        <p>{item.say}</p>
        {item.tex !== undefined && <Tex source={item.tex} />}
      </div>
    </li>
  );

  const method = (item: NoteMethodBlock) => (
    <section key={item.id}>
      <h3>{item.title}</h3>
      <ol className="steps">{item.steps.map(step)}</ol>
    </section>
  );

  const block = (item: NoteBlock, index: number) => {
    switch (item.kind) {
      case "heading":
        return <h2 key={index}>{item.text}</h2>;
      case "given":
        return (
          <section key={index} className="note-step" style={animated()}>
            <h3>Diketahui:</h3>
            <ul className="given">
              {item.items.map((entry) => (
                <li key={entry.label}>
                  {entry.label} = {entry.value}
                </li>
              ))}
            </ul>
          </section>
        );
      case "asked":
        return (
          <section key={index} className="note-step" style={animated()}>
            <h3>Ditanya:</h3>
            <p>{item.text}</p>
          </section>
        );
      case "method":
        if (showAll) return method(item);
        if (item !== methods[0] || !active) return null;
        return (
          <div key={index}>
            {methods.length > 1 && (
              <div className="tabs" role="group" aria-label="Pilih cara">
                {methods.map((m, i) => (
                  <button
                    key={m.id}
                    aria-pressed={m === active}
                    onClick={() => onMethod(i)}
                  >
                    Cara {i + 1}
                  </button>
                ))}
              </div>
            )}
            {method(active)}
          </div>
        );
      case "step":
        return (
          <ol key={index} className="steps">
            {step(item)}
          </ol>
        );
      case "conclusion":
        return (
          <p key={index} className="conclusion note-step" style={animated()}>
            <mark>{item.text}</mark>
          </p>
        );
      case "warning":
        return (
          <p key={index} className="warning" role="status">
            ⚠ {item.text}
          </p>
        );
      case "table":
        return (
          <table key={index}>
            <thead>
              <tr>
                {item.columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      case "visual":
        return null;
    }
  };

  return (
    <article
      className="note"
      data-instant={instant}
      aria-label="Catatan penyelesaian"
    >
      {note.blocks.map(block)}
    </article>
  );
}
