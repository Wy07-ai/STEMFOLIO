/** Exact rational value represented by a reduced numerator and positive denominator. */
export interface Rat {
  n: bigint;
  d: bigint;
}

/** Unit exponent represented without using an imprecise domain number. */
export interface UnitFactor {
  unit: string;
  exponent: bigint;
}

/** A product of unit factors, optionally carrying a display label. */
export interface UnitExpr {
  factors: UnitFactor[];
  label?: string;
}

/** Exact or high-precision numeric value used throughout the domain. */
export type ExactValue =
  | { kind: "rat"; n: bigint; d: bigint }
  | { kind: "surd"; terms: Array<{ c: Rat; r: bigint }> }
  | { kind: "pi"; c: Rat }
  | { kind: "dec"; v: string; prec: number };

/** A numeric value paired with its unit and optional claimed significant figures. */
export interface Quantity {
  value: ExactValue;
  unit: UnitExpr;
  sig?: number;
}

/** Raw form value before parsing and validation. */
export type RawInput =
  | { kind: "text"; text: string }
  | { kind: "choice"; value: string }
  | { kind: "list"; items: string[] };

/** Severity levels used for validation diagnostics. */
export type Severity = "error" | "warning" | "info";

/** Structured validation diagnostic suitable for localization and display. */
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

/** JSON-compatible expression tree; each expression form is narrowed by kind. */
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

/** Lifecycle states shared by authored content modules. */
export type ModuleStatus = "draft" | "review" | "published" | "deprecated";

/** Audience track used to separate foundational and advanced material. */
export type ContentTrack = "dasar" | "lanjut";

/** Common stable metadata attached to a content module. */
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

/** Range limits are stored as text so domain values are never JavaScript numbers. */
export interface InputRange {
  min?: string;
  max?: string;
  minExclusive?: boolean;
  maxExclusive?: boolean;
}

/** Allowed and default units for a scenario input. */
export interface InputUnit {
  allowed: string[];
  default: string;
}

/** Shared presentation and validation fields for scenario inputs. */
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

/** Input accepting a general exact numeric value. */
export interface NumberInputSpec extends InputSpecBase {
  kind: "number";
}

/** Input accepting an integer-valued quantity. */
export interface IntegerInputSpec extends InputSpecBase {
  kind: "integer";
}

/** Input accepting a rational value. */
export interface FractionInputSpec extends InputSpecBase {
  kind: "fraction";
}

/** Input accepting a percentage. */
export interface PercentInputSpec extends InputSpecBase {
  kind: "percent";
}

/** Input selecting one value from a fixed set of choices. */
export interface ChoiceInputSpec extends InputSpecBase {
  kind: "choice";
  choices: Array<{ value: string; label: string }>;
}

/** Input accepting a list of raw data values. */
export interface ListInputSpec extends InputSpecBase {
  kind: "list";
}

/** Discriminated input schema for a solver form. */
export type InputSpec =
  | NumberInputSpec
  | IntegerInputSpec
  | FractionInputSpec
  | PercentInputSpec
  | ChoiceInputSpec
  | ListInputSpec;

/** A derived scenario value calculated from an expression tree. */
export interface DerivedNode {
  key: string;
  expr: ExprAst;
  unit?: string;
  label: string;
  tex: string;
  requires?: string[];
}

/** Detail threshold controlling whether a step template is displayed. */
export type StepDetail = "ringkas" | "standar" | "lengkap";

/** Kinds of authored steps used by method templates. */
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

/** Shared content carried by every method step template. */
export interface StepTemplateFields {
  id: string;
  say: string;
  tex?: string;
  uses?: string[];
  showIf?: ExprAst;
  detail?: StepDetail;
}

/** A method step template discriminated by its pedagogical kind. */
export type StepTemplate = {
  [K in StepTemplateKind]: StepTemplateFields & { kind: K };
}[StepTemplateKind];

/** A solution approach and its ordered authored steps. */
export interface MethodDef {
  id: string;
  title: string;
  when?: ExprAst;
  steps: StepTemplate[];
}

/** Supported rounding modes for displayed values. */
export type RoundingMode = "half-up" | "down" | "up" | "half-even";

/** Display rounding configuration for an answer. */
export interface RoundingSpec {
  mode: RoundingMode;
  decimals: number;
}

/** Format and sentence template for a scenario's final answer. */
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

/** Additional scenario validation rule, interpreted by the engine. */
export interface ValidationRule {
  kind: string;
  fields?: string[];
  params?: Record<string, string>;
}

/** Stable sample input and expected output used as a content fixture. */
export interface ExampleCase {
  id: string;
  inputs: Record<string, string>;
  expect: Record<string, string>;
}

/** Scenario rendering hint for deterministic diagrams or visual aids. */
export interface VisualSpec {
  kind: string;
  [key: string]: string | string[];
}

/** Scenario calculation mode, discriminated between a graph and registered solver. */
export type ScenarioEngine =
  | { kind: "graph" }
  | { kind: "solver"; solverId: string; params?: Record<string, unknown> };

/** Complete authored definition consumed by the deterministic solver. */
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

/** Detail level for the generated explanation. */
export type SolveDetail = "ringkas" | "standar" | "lengkap";

/** π representation policy used during solving and note generation. */
export type PiMode = "22/7" | "3.14" | "symbolic" | "full";

/** Numeric display conventions used in generated notes. */
export type NumberStyle = "id" | "intl";

/** Preferred representation for the final calculated result. */
export type ResultForm = "eksak" | "desimal" | "campuran";

/** Engine-only options that can affect solver results or generated text. */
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

/** Request to solve one scenario using raw form input and engine options. */
export interface SolveRequest {
  scenarioId: string;
  inputs: Record<string, RawInput>;
  options: SolveOptions;
}

/** Heading note block naming the scenario or section. */
export interface NoteHeadingBlock {
  kind: "heading";
  text: string;
}

/** Given values displayed at the start of a solution note. */
export interface NoteGivenBlock {
  kind: "given";
  items: Array<{ label: string; value: string; tex?: string }>;
}

/** Question or target displayed in the note. */
export interface NoteAskedBlock {
  kind: "asked";
  text: string;
}

/** Numbered calculation or explanation step within a method. */
export interface NoteStepBlock {
  kind: "step";
  n: number;
  stepKind: StepTemplateKind;
  say: string;
  tex?: string;
}

/** Named solution method and the ordered steps that belong to it. */
export interface NoteMethodBlock {
  kind: "method";
  id: string;
  title: string;
  steps: NoteStepBlock[];
}

/** Final answer statement for a solution note. */
export interface NoteConclusionBlock {
  kind: "conclusion";
  text: string;
  tex?: string;
}

/** Non-blocking caution or contextual warning in the note. */
export interface NoteWarningBlock {
  kind: "warning";
  text: string;
}

/** Tabular content displayed in a note. */
export interface NoteTableBlock {
  kind: "table";
  columns: string[];
  rows: string[][];
}

/** Deterministic visual or diagram reference displayed in a note. */
export interface NoteVisualBlock {
  kind: "visual";
  visual: VisualSpec;
}

/** Ordered, renderable content blocks composing a solver note. */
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

/** Final UI-independent note document returned by the solver. */
export interface NoteDocument {
  scenarioId: string;
  title: string;
  blocks: NoteBlock[];
  meta: {
    engineVersion: string;
    contentVersion: string;
  };
}

/** Versions identifying the engine and content used to create a note. */
export interface SolveMeta {
  engineVersion: string;
  contentVersion: string;
}

/** Discriminated result of solving a scenario. */
export type SolveResult =
  | { kind: "success"; note: NoteDocument; meta: SolveMeta }
  | { kind: "failure"; issues: ValidationIssue[] };
