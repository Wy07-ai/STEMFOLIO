import { DEMO_SCENARIO_ID, solveVolumeBakDemo } from "@mipafolio/engine";
import type {
  NoteDocument,
  RawInput,
  ScenarioDef,
  SolveOptions,
  ValidationIssue,
} from "@mipafolio/engine-types";
import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { register } from "../../shortcuts/manager.js";
import { useData, useUi } from "../../state/stores.js";
import type { Settings } from "../../storage/schema.js";
import { InputForm } from "./InputForm.js";
import { NoteRenderer } from "./NoteRenderer.js";

const toOptions = (s: Settings): SolveOptions => ({
  detail: s.detail,
  altMethods: s.altMethods,
  roundMode: "half-up",
  decimals: s.decimals,
  roundEachStep: false,
  sigFigs: { on: false },
  piMode: "symbolic",
  gValue: "10",
  molarVolume: "22.4",
  quartileMethod: "eksklusif",
  numberStyle: s.numberStyle,
  resultForm: "campuran",
  sciThreshold: { low: -3, high: 7 },
  showTransitions: s.showTransitions,
  showPitfalls: true,
  showSI: true,
  stepNumbering: s.stepNumbering,
});

const defaults = (def: ScenarioDef): Record<string, string> =>
  Object.fromEntries(
    def.inputs.flatMap((i) => [
      [i.key, i.default],
      ...(i.unit ? [[`${i.key}.unit`, i.unit.default]] : []),
    ]),
  );

export function SolverPage({ def }: { def: ScenarioDef }) {
  const { settings, notes, saveNote } = useData();
  const say = useUi((s) => s.say);
  const { pathname } = useLocation();
  const savedId = useSearchParams()[0].get("catatan");
  const [values, setValues] = useState(() => ({
    ...defaults(def),
    ...notes.find((n) => n.id === savedId && n.scenarioId === def.id)?.inputs,
  }));
  const [note, setNote] = useState<NoteDocument | null>(null);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [methodIndex, setMethodIndex] = useState(0);
  const [instant, setInstant] = useState(false);
  const noteRef = useRef<HTMLDivElement>(null);

  const solve = () => {
    const inputs: Record<string, RawInput> = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        { kind: "text", text: value },
      ]),
    );
    const result = solveVolumeBakDemo(inputs, toOptions(settings));
    setInstant(false);
    if (result.kind === "success") {
      setIssues([]);
      setNote(result.note);
      requestAnimationFrame(() =>
        noteRef.current?.scrollIntoView({ block: "nearest" }),
      );
    } else {
      setNote(null);
      setIssues(result.issues);
      const first = result.issues[0]?.field;
      if (first) document.getElementById(`input-${first}`)?.focus();
    }
  };

  const save = () => {
    const now = Date.now();
    saveNote({
      id: `${def.id}:${now}`,
      scenarioId: def.id,
      title: def.title,
      path: pathname,
      inputs: values,
      createdAt: now,
      updatedAt: now,
    });
    say("Tersimpan di halaman Catatan.");
  };

  const reset = () => {
    setValues(defaults(def));
    setNote(null);
    setIssues([]);
  };

  // Perubahan pengaturan menghitung ulang catatan yang sedang tampil.
  useEffect(() => {
    if (note) solve();
  }, [settings]);

  useEffect(() =>
    register(
      {
        id: "note.solve",
        group: "Catatan",
        keys: ["Enter"],
        mod: true,
        allowInInput: true,
        description: "Hitung",
        run: solve,
      },
      {
        id: "note.all",
        group: "Catatan",
        keys: ["a"],
        description: "Tampilkan semua langkah",
        run: () => setInstant(true),
      },
      {
        id: "note.prev",
        group: "Catatan",
        keys: ["["],
        description: "Cara sebelumnya",
        run: () => setMethodIndex((i) => Math.max(0, i - 1)),
      },
      {
        id: "note.next",
        group: "Catatan",
        keys: ["]"],
        description: "Cara berikutnya",
        run: () =>
          setMethodIndex((i) => Math.min(def.methods.length - 1, i + 1)),
      },
      {
        id: "note.save",
        group: "Catatan",
        keys: ["s"],
        description: "Simpan catatan",
        run: () => (note ? save() : false),
      },
      {
        id: "note.reset",
        group: "Catatan",
        keys: ["r"],
        description: "Atur ulang formulir",
        run: reset,
      },
      {
        id: "note.first",
        group: "Catatan",
        keys: ["e"],
        description: "Ke kolom pertama",
        run: () => document.querySelector<HTMLElement>("[data-first]")?.focus(),
      },
    ),
  );

  if (def.id !== DEMO_SCENARIO_ID)
    return <p>Solver untuk skenario ini belum tersedia.</p>;

  return (
    <>
      <h1>{def.title}</h1>
      {def.status !== "published" && (
        <p className="badge">Contoh uji tampilan · belum ditinjau</p>
      )}
      <p>{def.story}</p>
      <InputForm
        inputs={def.inputs}
        values={values}
        issues={issues}
        numberStyle={settings.numberStyle}
        onChange={(key, value) => {
          setValues((old) => ({ ...old, [key]: value }));
          setIssues((old) => old.filter((i) => i.field !== key));
          setNote(null);
        }}
        onSubmit={solve}
        onReset={reset}
      />
      <div ref={noteRef} aria-live="polite">
        {note && (
          <>
            <NoteRenderer
              note={note}
              settings={settings}
              methodIndex={methodIndex}
              onMethod={setMethodIndex}
              instant={instant || settings.writeSpeed === "mati"}
            />
            <div className="actions">
              <button onClick={save}>Simpan catatan</button>
              {import.meta.env.MODE !== "preview-file" && (
                <button onClick={() => window.print()}>Cetak</button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
