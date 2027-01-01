# Kontrak publik

`@mipafolio/engine-types` berisi deklarasi tipe bersama saja. Paket tidak menyediakan
implementasi atau nilai runtime. Seluruh varian objek menggunakan `kind` sebagai discriminator.

```ts
export interface Rat {
  n: bigint;
  d: bigint;
}

export interface UnitFactor {
  unit: string;
  exponent: bigint;
}

export interface UnitExpr {
  factors: UnitFactor[];
  label?: string;
}

export type ExactValue =
  | { kind: "rat"; n: bigint; d: bigint }
  | { kind: "surd"; terms: Array<{ c: Rat; r: bigint }> }
  | { kind: "pi"; c: Rat }
  | { kind: "dec"; v: string; prec: number };

export interface Quantity {
  value: ExactValue;
  unit: UnitExpr;
  sig?: number;
}

export type RawInput =
  | { kind: "text"; text: string }
  | { kind: "choice"; value: string }
  | { kind: "list"; items: string[] };

export type Severity = "error" | "warning" | "info";

export interface ValidationIssue {
  code: string;
  severity: Severity;
  layer: "L1" | "L2" | "L3" | "L4" | "L5";
  field?: string;
  fields?: string[];
  params: Record<string, string>;
  messageKey: string;
  hintKey?: string;
  fixes?: Array<{ label: string; patch: Record<string, string> }>;
}

export type ExprAst =
  | { kind: "num"; value: ExactValue }
  | { kind: "ref"; key: string }
  | { kind: "add"; args: ExprAst[] }
  | { kind: "sub"; left: ExprAst; right: ExprAst }
  | { kind: "mul"; args: ExprAst[] }
  | { kind: "div"; numerator: ExprAst; denominator: ExprAst }
  | { kind: "pow"; base: ExprAst; exponent: ExprAst }
  | { kind: "sqrt"; radicand: ExprAst }
  | { kind: "convert"; value: ExprAst; to: string }
  | { kind: "const"; name: string };

export type ModuleStatus = "draft" | "review" | "published" | "deprecated";
export type ContentTrack = "dasar" | "lanjut";

export interface ModuleMeta {
  id: string;
  status: ModuleStatus;
  version: number;
  track: ContentTrack;
  author?: string;
  reviewedBy?: string[];
  updatedAt: string;
  tags: string[];
}

export interface InputRange {
  min?: string;
  max?: string;
  minExclusive?: boolean;
  maxExclusive?: boolean;
}

export interface InputUnit {
  allowed: string[];
  default: string;
}

export interface InputSpecBase {
  key: string;
  label: string;
  symbolTex?: string;
  unit?: InputUnit;
  range?: InputRange;
  default: string;
  helper?: string;
  optional?: boolean;
}

export interface NumberInputSpec extends InputSpecBase {
  kind: "number";
}

export interface IntegerInputSpec extends InputSpecBase {
  kind: "integer";
}

export interface FractionInputSpec extends InputSpecBase {
  kind: "fraction";
}

export interface PercentInputSpec extends InputSpecBase {
  kind: "percent";
}

export interface ChoiceInputSpec extends InputSpecBase {
  kind: "choice";
  choices: Array<{ value: string; label: string }>;
}

export interface ListInputSpec extends InputSpecBase {
  kind: "list";
}

export type InputSpec =
  | NumberInputSpec
  | IntegerInputSpec
  | FractionInputSpec
  | PercentInputSpec
  | ChoiceInputSpec
  | ListInputSpec;

export interface DerivedNode {
  key: string;
  expr: ExprAst;
  unit?: string;
  label: string;
  tex: string;
  requires?: string[];
}

export type StepDetail = "ringkas" | "standar" | "lengkap";
export type StepTemplateKind =
  | "given"
  | "asked"
  | "formula"
  | "substitute"
  | "compute"
  | "convert"
  | "transition"
  | "check"
  | "conclude"
  | "note";

export interface StepTemplateFields {
  id: string;
  say: string;
  tex?: string;
  uses?: string[];
  showIf?: ExprAst;
  detail?: StepDetail;
}

export type StepTemplate = {
  [K in StepTemplateKind]: StepTemplateFields & { kind: K };
}[StepTemplateKind];

export interface MethodDef {
  id: string;
  title: string;
  when?: ExprAst;
  steps: StepTemplate[];
}

export type RoundingMode = "half-up" | "down" | "up" | "half-even";

export interface RoundingSpec {
  mode: RoundingMode;
  decimals: number;
}

export interface AnswerSpec {
  key: string;
  label: string;
  unit: string;
  display: {
    mode: "exact" | "decimal" | "mixed";
    round?: RoundingSpec;
  };
  sentenceTemplate: string;
}

export interface ValidationRule {
  kind: string;
  fields?: string[];
  params?: Record<string, string>;
}

export interface ExampleCase {
  id: string;
  inputs: Record<string, string>;
  expect: Record<string, string>;
}

export interface VisualSpec {
  kind: string;
  [key: string]: string | string[];
}

export type ScenarioEngine =
  | { kind: "graph" }
  | { kind: "solver"; solverId: string; params?: Record<string, unknown> };

export interface ScenarioDef extends ModuleMeta {
  topicId: string;
  title: string;
  story: string;
  engine: ScenarioEngine;
  inputs: InputSpec[];
  derived?: DerivedNode[];
  methods: MethodDef[];
  answer: AnswerSpec;
  validation: ValidationRule[];
  examples: ExampleCase[];
  visuals?: VisualSpec[];
}

export type SolveDetail = "ringkas" | "standar" | "lengkap";
export type PiMode = "22/7" | "3.14" | "symbolic" | "full";
export type NumberStyle = "id" | "intl";
export type ResultForm = "eksak" | "desimal" | "campuran";

export interface SolveOptions {
  detail: SolveDetail;
  altMethods: "semua" | "tombol" | "tersembunyi";
  roundMode: RoundingMode;
  decimals: number;
  roundEachStep: boolean;
  sigFigs: { on: boolean; n?: number };
  piMode: PiMode;
  gValue: "10" | "9.8" | "9.80665";
  molarVolume: "22.4" | "22.711";
  quartileMethod: "inklusif" | "eksklusif";
  numberStyle: NumberStyle;
  resultForm: ResultForm;
  sciThreshold: { low: number; high: number };
  showTransitions: boolean;
  showPitfalls: boolean;
  showSI: boolean;
  stepNumbering: "angka" | "huruf" | "tanpa";
}

export interface SolveRequest {
  scenarioId: string;
  inputs: Record<string, RawInput>;
  options: SolveOptions;
}

export interface NoteHeadingBlock {
  kind: "heading";
  text: string;
}

export interface NoteGivenBlock {
  kind: "given";
  items: Array<{ label: string; value: string; tex?: string }>;
}

export interface NoteAskedBlock {
  kind: "asked";
  text: string;
}

export interface NoteStepBlock {
  kind: "step";
  n: number;
  stepKind: StepTemplateKind;
  say: string;
  tex?: string;
}

export interface NoteMethodBlock {
  kind: "method";
  id: string;
  title: string;
  steps: NoteStepBlock[];
}

export interface NoteConclusionBlock {
  kind: "conclusion";
  text: string;
  tex?: string;
}

export interface NoteWarningBlock {
  kind: "warning";
  text: string;
}

export interface NoteTableBlock {
  kind: "table";
  columns: string[];
  rows: string[][];
}

export interface NoteVisualBlock {
  kind: "visual";
  visual: VisualSpec;
}

export type NoteBlock =
  | NoteHeadingBlock
  | NoteGivenBlock
  | NoteAskedBlock
  | NoteMethodBlock
  | NoteStepBlock
  | NoteConclusionBlock
  | NoteWarningBlock
  | NoteTableBlock
  | NoteVisualBlock;

export interface NoteDocument {
  scenarioId: string;
  title: string;
  blocks: NoteBlock[];
  meta: {
    engineVersion: string;
    contentVersion: string;
  };
}

export interface SolveMeta {
  engineVersion: string;
  contentVersion: string;
}

export type SolveResult =
  | { kind: "success"; note: NoteDocument; meta: SolveMeta }
  | { kind: "failure"; issues: ValidationIssue[] };
```

`@mipafolio/engine` mengekspos operasi Rational pada `src/numeric/rational.ts`.
`rat(n, d?)` selalu menghasilkan pecahan tereduksi dengan penyebut positif;
penyebut nol pada pembentuk merupakan input tidak valid. `div(a, b)` mengembalikan
`Result<Rat, DivisionByZeroError>` sehingga pembagian dengan nol dilaporkan sebagai
`{ ok: false, error: { code: "DIVISION_BY_ZERO" } }`. `floor` dan `ceil` menghasilkan
`bigint`, sedangkan `toDecimalString(r, digits)` membulatkan setengah menjauhi nol.
`serialize` mengubah BigInt menjadi string desimal dalam bentuk JSON-aman dan
`revive`/`reviveExact` mengembalikannya ke BigInt dengan normalisasi Rational.

Parser angka publik tersedia dari `@mipafolio/engine`:
`parseNumber(text, style)` mengembalikan Rational eksak, teks `readout` untuk
konfirmasi interpretasi, dan `notice` opsional untuk input ambigu. Kegagalan
mengembalikan `ValidationIssue` pada lapisan `L1`. `parseList(text)` memisahkan
daftar menjadi token teks; setiap token dapat diproses dengan `parseNumber`.
Keduanya menormalisasi minus Unicode dan digit Arab-Indic, serta menerapkan
batas 60 digit dan 500 item.

Pembulatan dan format numerik juga diekspor dari `@mipafolio/engine`:
`roundRat(r, decimals, mode)` menerima jumlah desimal negatif maupun positif,
dengan `down` menuju nol dan `up` menjauhi nol; `roundSig(r, n)` memakai
`half-up`. `toScientific(r, digits)` menganggap `digits` sebagai banyak angka
penting dan mengembalikan mantissa teks serta eksponen `bigint`.
`formatNumber` menerima `{ style, decimals, sci }`; `formatRupiah` membulatkan
ke rupiah utuh dan `formatPercent` memformat nilai rasio sebagai persen. Format
ID/Intl dibuat manual dan tidak bergantung locale peramban.

Bentuk akar tersedia melalui `sqrtInt`, `sqrtRat`, `addSurd`, `mulSurd`,
`scale`, `simplify`, `toTex`, dan `toDecimal`. Hasil eksak mengikuti bentuk
`ExactValue` dengan suku berkoefisien Rational dan radikan square-free.
`sqrtInt`/operasi penyederhanaan mengembalikan `{ kind: "decimal-fallback",
reason: "radicand-too-large", radicand }` bila radikan melewati `10^15`;
gunakan jalur aproksimasi desimal pada kondisi tersebut. TeX dibuat dengan tag
`String.raw` lokal, dan pendekatan desimal memakai akar kuadrat integer BigInt.

## Tambahan fondasi UI (sementara sebelum P-008 sampai P-015)

### packages/engine

```ts
displayNumber(value: Rat, style: NumberStyle, decimals?: number): { text: string; approx: boolean }
evaluate(source: string, ans?: Rat | null): { ok: true; value: Rat } | { ok: false; code: CalcErrorCode }
UNIT_CATEGORIES: readonly UnitCategory[]
findUnit(categoryId: string, unitId: string): UnitDef | undefined
convert(value: Rat, from: UnitDef, to: UnitDef): Rat
// Sementara, diganti solve():
solveVolumeBakDemo(inputs: Record<string, RawInput>, options: SolveOptions): SolveResult
// Satuan dikirim sebagai input bernama `<key>.unit`.
```

### packages/content

```ts
JENJANG: readonly Jenjang[]
muatModul(jenjang: JenjangId, kelas: Kelas, mapel: MapelId): Promise<ModulMapel>
skemaSkenario // Zod, pemeriksaan minimum
tex`...`      // String.raw
```
