import type { RawInput, SolveOptions } from "@mipafolio/engine-types";
import { describe, expect, it } from "vitest";
import {
  convert,
  displayNumber,
  evaluate,
  findUnit,
  rat,
  solveVolumeBakDemo,
} from "../src/index.js";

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

const text = (value: string): RawInput => ({ kind: "text", text: value });
const bak = (p: string, l: string, t: string, f: string) => ({
  p: text(p),
  l: text(l),
  t: text(t),
  f: text(f),
});
const conclusion = (inputs: Record<string, RawInput>) => {
  const result = solveVolumeBakDemo(inputs, options);
  if (result.kind !== "success") throw new Error("gagal");
  return result.note.blocks.find((b) => b.kind === "conclusion");
};

describe("solver demo bak mandi", () => {
  // Hitung tangan: 80×60×50 = 240.000 cm³, ×3/4 = 180.000 cm³ = 180 L.
  it("menghasilkan 180 liter", () => {
    expect(conclusion(bak("80", "60", "50", "3/4"))).toMatchObject({
      text: "Jadi, air di dalam bak adalah 180 liter.",
    });
  });

  it("mengonversi satuan campuran (0,8 m = 80 cm)", () => {
    const inputs = {
      ...bak("0,8", "60", "50", "75%"),
      "p.unit": { kind: "choice", value: "m" } as const,
    };
    expect(conclusion(inputs)).toMatchObject({
      text: "Jadi, air di dalam bak adalah 180 liter.",
    });
  });

  // 10×10×10 = 1000 cm³, /3 = 333,33 cm³ = 0,333... L.
  it("menandai hasil yang dibulatkan", () => {
    expect(conclusion(bak("10", "10", "10", "1/3"))).toMatchObject({
      text: "Jadi, air di dalam bak kira-kira 0,33 liter.",
    });
  });

  it("mengembalikan galat per kolom", () => {
    const result = solveVolumeBakDemo(bak("", "-1", "abc", "5/4"), options);
    expect(
      result.kind === "failure" && result.issues.map((i) => [i.field, i.code]),
    ).toEqual([
      ["p", "E-EMPTY"],
      ["l", "E-RANGE-EXCL"],
      ["t", "E-PARSE"],
      ["f", "E-RANGE-MAX"],
    ]);
  });
});

describe("kalkulator", () => {
  const value = (source: string) => {
    const result = evaluate(source, rat(5n));
    return result.ok ? displayNumber(result.value, "id").text : result.code;
  };

  it.each([
    ["2+3*4", "14"],
    ["0,1+0,2", "0,3"],
    ["1/3+1/6", "0,5"],
    ["-2^2", "-4"],
    ["(-2)^2", "4"],
    ["2^3^2", "512"],
    ["200+10%", "220"],
    ["50%", "0,5"],
    ["3(4+1)", "15"],
    ["ANS+5", "10"],
    ["2*(3+1", "8"],
    ["1/0", "E-DIV-ZERO"],
    ["2+", "E-PARSE"],
    ["2^0,5", "E-POW"],
    ["9^999^2", "E-POW"],
  ])("%s = %s", (source, expected) => {
    expect(value(source)).toBe(expected);
  });
});

describe("konversi satuan", () => {
  const run = (cat: string, n: bigint, from: string, to: string) =>
    displayNumber(
      convert(rat(n), findUnit(cat, from)!, findUnit(cat, to)!),
      "id",
    ).text;

  it("tetap eksak", () => {
    expect(run("kecepatan", 72n, "kmh", "ms")).toBe("20");
    expect(run("volume", 180000n, "cm3", "L")).toBe("180");
    expect(run("suhu", 100n, "C", "F")).toBe("212");
    expect(run("suhu", 0n, "C", "K")).toBe("273,15");
  });
});
