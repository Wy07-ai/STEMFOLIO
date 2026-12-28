import { describe, expect, it } from "vitest";
import type {
  ExactValue,
  ExprAst,
  NoteBlock,
  NoteDocument,
  RawInput,
  SolveOptions,
  SolveResult,
} from "../src/index.js";

const exact: ExactValue = { kind: "rat", n: 3n, d: 4n };
const input: RawInput = { kind: "text", text: "3/4" };
const expression: ExprAst = {
  kind: "add",
  args: [
    { kind: "num", value: exact },
    { kind: "ref", key: "x" },
  ],
};
const options: SolveOptions = {
  detail: "standar",
  altMethods: "semua",
  roundMode: "half-up",
  decimals: 2,
  roundEachStep: false,
  sigFigs: { on: false },
  piMode: "symbolic",
  gValue: "10",
  molarVolume: "22.4",
  quartileMethod: "eksklusif",
  numberStyle: "id",
  resultForm: "campuran",
  sciThreshold: { low: -3, high: 7 },
  showTransitions: true,
  showPitfalls: true,
  showSI: true,
  stepNumbering: "angka",
};
const note: NoteDocument = {
  scenarioId: "mtk.sd56.contoh",
  title: "Contoh",
  blocks: [
    { kind: "heading", text: "Contoh" },
    {
      kind: "method",
      id: "cara-1",
      title: "Cara 1",
      steps: [{ kind: "step", n: 1, stepKind: "compute", say: "Hasil." }],
    },
  ],
  meta: { engineVersion: "1.0.0", contentVersion: "1.0.0" },
};

function describeInput(value: RawInput): string {
  switch (value.kind) {
    case "text":
      return value.text;
    case "choice":
      return value.value;
    case "list":
      return value.items.join("; ");
  }
}

function blockKind(block: NoteBlock): string {
  switch (block.kind) {
    case "heading":
    case "asked":
    case "conclusion":
    case "warning":
      return block.text;
    case "given":
      return block.items.map(({ label }) => label).join(", ");
    case "method":
      return block.steps.map(({ say }) => say).join(" ");
    case "step":
      return block.say;
    case "table":
      return block.columns.join(", ");
    case "visual":
      return block.visual.kind;
  }
}

describe("engine-types public contracts", () => {
  it("supports narrowing of input and note block unions", () => {
    expect(describeInput(input)).toBe("3/4");
    expect(note.blocks.map(blockKind)).toEqual(["Contoh", "Hasil."]);
  });

  it("uses kind to distinguish solve outcomes", () => {
    const result: SolveResult = {
      kind: "success",
      note,
      meta: { engineVersion: "1.0.0", contentVersion: "1.0.0" },
    };

    expect(result.kind).toBe("success");
    expect(expression.kind).toBe("add");
    expect(options.detail).toBe("standar");
  });
});
