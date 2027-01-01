import type {
  NoteBlock,
  NoteMethodBlock,
  NoteStepBlock,
  Rat,
  RawInput,
  SolveOptions,
  SolveResult,
  StepTemplateKind,
  ValidationIssue,
} from "@mipafolio/engine-types";
import { displayNumber, type DisplayNumber } from "../numeric/display.js";
import { parseNumber } from "../numeric/parse.js";
import { mul, rat } from "../numeric/rational.js";
import { convert, findUnit } from "../units/convert.js";

/**
 * SEMENTARA: solver khusus satu skenario untuk menguji UI.
 * Diganti oleh pipeline `solve()` umum pada P-015.
 */
export const DEMO_SCENARIO_ID = "mtk.sd56.volume-bak.sebagian-terisi";
export const DEMO_ENGINE_VERSION = "0.1.0-demo";

type Inputs = Record<string, RawInput>;

const issue = (
  code: string,
  field: string,
  layer: ValidationIssue["layer"],
): ValidationIssue => ({
  code,
  severity: "error",
  layer,
  field,
  params: {},
  messageKey: `validation.${code}`,
});

const textOf = (input: RawInput | undefined): string =>
  input?.kind === "text"
    ? input.text
    : input?.kind === "choice"
      ? input.value
      : "";

const texNumber = (text: string) => text.replace(/[.,]/g, "{$&}");

export function solveVolumeBakDemo(
  inputs: Inputs,
  options: SolveOptions,
): SolveResult {
  const issues: ValidationIssue[] = [];
  const values: Record<string, Rat> = {};
  const units: Record<string, string> = {};

  for (const key of ["p", "l", "t", "f"]) {
    const text = textOf(inputs[key]).trim();
    if (text === "") {
      issues.push(issue("E-EMPTY", key, "L1"));
      continue;
    }
    const parsed = parseNumber(text, options.numberStyle);
    if (!parsed.ok) {
      issues.push({ ...parsed.issue, field: key });
      continue;
    }
    values[key] = parsed.value;
    if (key === "f") {
      if (parsed.value.n < 0n) issues.push(issue("E-RANGE-MIN", key, "L3"));
      if (parsed.value.n > parsed.value.d)
        issues.push(issue("E-RANGE-MAX", key, "L3"));
    } else {
      units[key] = textOf(inputs[`${key}.unit`]) || "cm";
      if (!findUnit("panjang", units[key] ?? ""))
        issues.push(issue("E-UNIT-DIM", key, "L2"));
      if (parsed.value.n <= 0n) issues.push(issue("E-RANGE-EXCL", key, "L3"));
    }
  }
  if (issues.length > 0) return { kind: "failure", issues };

  const show = (r: Rat): DisplayNumber =>
    displayNumber(r, options.numberStyle, options.decimals);
  const plain = (r: Rat) => show(r).text;
  const num = (r: Rat) => texNumber(plain(r));
  const eq = (r: Rat) => (show(r).approx ? String.raw`\approx` : "=");
  const cm = findUnit("panjang", "cm")!;
  const toCm = (key: string) =>
    convert(values[key]!, findUnit("panjang", units[key]!)!, cm);

  const p = toCm("p");
  const l = toCm("l");
  const t = toCm("t");
  const f = values.f!;
  const full = mul(mul(p, l), t);
  const water = mul(f, full);
  const waterHeight = mul(f, t);
  const liters = mul(water, rat(1n, 1000n));
  const fTex = f.d === 1n ? f.n.toString() : String.raw`\frac{${f.n}}{${f.d}}`;

  /** Baris panjang dipecah di tanda "=" agar muat di layar HP. */
  const lines = (
    left: string,
    middle: string,
    relation: string,
    right: string,
  ) =>
    String.raw`\begin{aligned} ${left} &= ${middle} \\ &${relation} ${right} \end{aligned}`;

  type Draft = [
    StepTemplateKind,
    string,
    (string | undefined)?,
    ("transition" | "detail")?,
  ];
  const method = (
    id: string,
    title: string,
    drafts: Draft[],
  ): NoteMethodBlock => ({
    kind: "method",
    id,
    title,
    steps: drafts
      .filter(([, , , tag]) => {
        if (tag === "transition") return options.showTransitions;
        if (tag === "detail") return options.detail !== "ringkas";
        return true;
      })
      .map(([stepKind, say, tex], index): NoteStepBlock => ({
        kind: "step",
        n: index + 1,
        stepKind,
        say,
        ...(tex === undefined ? {} : { tex }),
      })),
  });

  const conversions: Draft[] = ["p", "l", "t"]
    .filter((key) => units[key] !== "cm")
    .map((key) => [
      "convert",
      `Samakan satuannya: ubah ${key} ke cm.`,
      String.raw`${key} = ${num(values[key]!)}\ \text{${units[key]}} ${eq(toCm(key))} ${num(toCm(key))}\ \text{cm}`,
    ]);

  const toLiter: Draft = [
    "convert",
    "Ingat: 1 liter = 1.000 cm³, jadi bagi dengan 1.000.",
    String.raw`${num(water)} \div 1{.}000 ${eq(liters)} ${num(liters)}\ \text{liter}`,
  ];

  const methods = [
    method("cara-1", "Cara 1: hitung volume penuh, lalu ambil bagiannya", [
      ...conversions,
      [
        "transition",
        "Karena yang ditanya banyak air, kita cari dulu volume bak jika penuh.",
        undefined,
        "transition",
      ],
      [
        "formula",
        "Rumus volume balok:",
        String.raw`V = p \times l \times t`,
        "detail",
      ],
      [
        "substitute",
        "Masukkan nilai yang diketahui.",
        lines(
          "V",
          String.raw`${num(p)} \times ${num(l)} \times ${num(t)}`,
          eq(full),
          String.raw`${num(full)}\ \text{cm}^3`,
        ),
      ],
      [
        "compute",
        "Air hanya mengisi sebagian bak.",
        lines(
          String.raw`V_{\text{air}}`,
          String.raw`${fTex} \times ${num(full)}`,
          eq(water),
          String.raw`${num(water)}\ \text{cm}^3`,
        ),
      ],
      toLiter,
    ]),
    method("cara-2", "Cara 2: cari tinggi air dahulu", [
      ...conversions,
      [
        "compute",
        "Tinggi air adalah bagian terisi dikali tinggi bak.",
        String.raw`t_{\text{air}} = ${fTex} \times ${num(t)} ${eq(waterHeight)} ${num(waterHeight)}\ \text{cm}`,
      ],
      [
        "substitute",
        "Air berbentuk balok setinggi itu.",
        lines(
          String.raw`V_{\text{air}}`,
          String.raw`${num(p)} \times ${num(l)} \times ${num(waterHeight)}`,
          eq(water),
          String.raw`${num(water)}\ \text{cm}^3`,
        ),
      ],
      toLiter,
    ]),
  ];

  const inputValue = (key: string) => plain(values[key]!);
  const fText = f.d === 1n ? `${f.n}` : `${f.n}/${f.d}`;
  const answer = show(liters);
  const title = "Volume Bak Mandi Terisi Sebagian";
  const blocks: NoteBlock[] = [
    { kind: "heading", text: title },
    {
      kind: "given",
      items: [
        ...(["p", "l", "t"] as const).map((key) => ({
          label: key,
          value: `${inputValue(key)} ${units[key]}`,
        })),
        { label: "bagian terisi", value: fText },
      ],
    },
    { kind: "asked", text: "Banyak air di dalam bak (dalam liter)." },
    ...(options.altMethods === "tersembunyi" ? methods.slice(0, 1) : methods),
    {
      kind: "conclusion",
      text: `Jadi, air di dalam bak ${answer.approx ? "kira-kira " : "adalah "}${answer.text} liter.`,
    },
  ];
  if (f.n === 0n) {
    blocks.push({
      kind: "warning",
      text: "Bagian terisi 0, jadi bak masih kosong.",
    });
  }

  const meta = { engineVersion: DEMO_ENGINE_VERSION, contentVersion: "1" };
  return {
    kind: "success",
    meta,
    note: { scenarioId: DEMO_SCENARIO_ID, title, blocks, meta },
  };
}
