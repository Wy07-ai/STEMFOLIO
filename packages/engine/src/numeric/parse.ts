import type {
  NumberStyle,
  Rat,
  ValidationIssue,
} from "@kertas-folio/engine-types";
import { rat } from "./rational.js";

export type ParseNumberResult =
  | {
      ok: true;
      value: Rat;
      readout: string;
      notice?: ValidationIssue;
    }
  | { ok: false; issue: ValidationIssue };

export type ParseListResult =
  | { ok: true; value: string[] }
  | { ok: false; issue: ValidationIssue };

const MAX_DIGITS = 60;
const MAX_LIST_ITEMS = 500;
const MAX_EXPONENT = 5_000n;

function makeIssue(
  code: string,
  params: Record<string, string>,
  severity: ValidationIssue["severity"] = "error",
  fixes?: ValidationIssue["fixes"],
): ValidationIssue {
  return {
    code,
    severity,
    layer: "L1",
    params,
    messageKey: `validation.${code}`,
    ...(fixes === undefined ? {} : { fixes }),
  };
}

function tooLongIssue(kind: "digits" | "items", text: string): ValidationIssue {
  const limit = kind === "digits" ? MAX_DIGITS : MAX_LIST_ITEMS;
  return makeIssue("E-TOO-LONG", { text, limit: limit.toString(), kind });
}

function parseIssue(text: string, reason: string): ValidationIssue {
  return makeIssue("E-PARSE", { text, reason });
}

function normalizeText(text: string, preserveWhitespace: boolean): string {
  const normalized = text
    .replace(/\p{Cf}/gu, "")
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/gu, (digit) => {
      const codePoint = digit.codePointAt(0);
      if (codePoint === undefined) return digit;
      const zero = codePoint >= 0x06f0 ? 0x06f0 : 0x0660;
      return String(codePoint - zero);
    })
    .replace(/\u066b/g, ".")
    .replace(/\u066c/g, ",")
    .replace(/\u2212/g, "-");

  return preserveWhitespace
    ? normalized.replace(/\s+/gu, " ").trim()
    : normalized.replace(/\s+/gu, "");
}

function digitCount(text: string): number {
  return (text.match(/\d/g) ?? []).length;
}

function fractionFromDecimal(text: string, style: NumberStyle): {
  value: Rat;
  ambiguousInteger?: bigint;
} | null {
  let source = text;
  let sign = 1n;
  if (source.startsWith("+") || source.startsWith("-")) {
    if (source[0] === "-") sign = -1n;
    source = source.slice(1);
  }
  if (source.length === 0) return null;

  const decimalSeparator = style === "id" ? "," : ".";
  const groupingSeparator = style === "id" ? "." : ",";
  let integerPart = source;
  let fractionPart = "";
  let ambiguousInteger: bigint | undefined;

  if (source.includes(decimalSeparator)) {
    const pieces = source.split(decimalSeparator);
    if (pieces.length !== 2 || !/^\d+$/.test(pieces[1] ?? "")) return null;
    integerPart = pieces[0] ?? "";
    fractionPart = pieces[1] ?? "";
    if (integerPart.includes(groupingSeparator)) {
      const grouped = integerPart.split(groupingSeparator);
      if (
        grouped.length < 2 ||
        !/^\d{1,3}$/.test(grouped[0] ?? "") ||
        grouped.slice(1).some((part) => !/^\d{3}$/.test(part))
      ) {
        return null;
      }
      integerPart = grouped.join("");
    } else if (integerPart !== "" && !/^\d+$/.test(integerPart)) {
      return null;
    }
  } else if (source.includes(groupingSeparator)) {
    const grouped = source.split(groupingSeparator);
    if (grouped.some((part) => part.length === 0 || !/^\d+$/.test(part))) {
      return null;
    }

    if (
      grouped.length > 2 &&
      /^\d{1,3}$/.test(grouped[0] ?? "") &&
      grouped.slice(1).every((part) => /^\d{3}$/.test(part))
    ) {
      integerPart = grouped.join("");
    } else if (
      grouped.length === 2 &&
      /^\d+$/.test(grouped[0] ?? "") &&
      /^\d{3}$/.test(grouped[1] ?? "") &&
      (grouped[0]?.length ?? 0) <= 3
    ) {
      integerPart = grouped.join("");
      ambiguousInteger = BigInt(integerPart);
    } else if (grouped.length === 2) {
      integerPart = grouped[0] ?? "";
      fractionPart = grouped[1] ?? "";
    } else {
      return null;
    }
  }

  if (integerPart === "" && fractionPart === "") return null;
  if (integerPart !== "" && !/^\d+$/.test(integerPart)) return null;
  if (fractionPart !== "" && !/^\d+$/.test(fractionPart)) return null;

  const denominator = 10n ** BigInt(fractionPart.length);
  const whole = integerPart === "" ? 0n : BigInt(integerPart);
  const fractional = fractionPart === "" ? 0n : BigInt(fractionPart);
  const numerator = sign * (whole * denominator + fractional);
  return {
    value: rat(numerator, denominator),
    ...(ambiguousInteger === undefined ? {} : { ambiguousInteger }),
  };
}

function parseScientific(text: string): { mantissa: string; exponent: bigint } | null {
  const exponentMatch = /^(.+?)[eE]([+-]?\d+)$/.exec(text);
  if (exponentMatch) {
    return {
      mantissa: exponentMatch[1] ?? "",
      exponent: BigInt(exponentMatch[2] ?? "0"),
    };
  }

  const powerMatch = /^(.+?)(?:[xX×*])10\^([+-]?\d+)$/i.exec(text);
  if (!powerMatch) return null;
  return {
    mantissa: powerMatch[1] ?? "",
    exponent: BigInt(powerMatch[2] ?? "0"),
  };
}

function numberWordsUnderThousand(value: bigint): string {
  const small: Record<string, string> = {
    "0": "nol",
    "1": "satu",
    "2": "dua",
    "3": "tiga",
    "4": "empat",
    "5": "lima",
    "6": "enam",
    "7": "tujuh",
    "8": "delapan",
    "9": "sembilan",
  };
  const word = (digit: bigint) => small[digit.toString()] ?? digit.toString();

  if (value < 10n) return word(value);
  if (value === 10n) return "sepuluh";
  if (value === 11n) return "sebelas";
  if (value < 20n) return `${word(value % 10n)} belas`;
  if (value < 100n) {
    return `${word(value / 10n)} puluh${
      value % 10n === 0n ? "" : ` ${numberWordsUnderThousand(value % 10n)}`
    }`;
  }
  if (value === 100n) return "seratus";
  if (value < 200n) return `seratus ${numberWordsUnderThousand(value - 100n)}`;
  return `${word(value / 100n)} ratus${
    value % 100n === 0n ? "" : ` ${numberWordsUnderThousand(value % 100n)}`
  }`;
}

function numberWords(value: bigint): string {
  if (value < 0n || value > 999_999n) return value.toString();
  if (value < 1_000n) return numberWordsUnderThousand(value);
  const thousands = value / 1_000n;
  const remainder = value % 1_000n;
  const prefix = thousands === 1n ? "seribu" : `${numberWordsUnderThousand(thousands)} ribu`;
  return remainder === 0n ? prefix : `${prefix} ${numberWordsUnderThousand(remainder)}`;
}

function exactReadout(value: Rat): string {
  if (value.d === 1n) return value.n.toString();
  return `${value.n}/${value.d}`;
}

export function parseNumber(text: string, style: NumberStyle): ParseNumberResult {
  const normalized = normalizeText(text, true);
  if (digitCount(normalized) > MAX_DIGITS) {
    return { ok: false, issue: tooLongIssue("digits", text) };
  }
  if (normalized.length === 0) {
    return { ok: false, issue: parseIssue(text, "empty") };
  }

  let source = normalized.replace(/\s+/gu, "");
  let isPercent = false;
  if (source.endsWith("%")) {
    isPercent = true;
    source = source.slice(0, -1);
  }
  if (source.includes("%")) {
    return { ok: false, issue: parseIssue(text, "percent-position") };
  }

  const mixed = /^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(normalized);
  let value: Rat;
  let ambiguousInteger: bigint | undefined;
  if (mixed && !isPercent) {
    const sign = mixed[1] === "-" ? -1n : 1n;
    const whole = BigInt(mixed[2] ?? "0");
    const numerator = BigInt(mixed[3] ?? "0");
    const denominator = BigInt(mixed[4] ?? "0");
    if (denominator === 0n) {
      return { ok: false, issue: parseIssue(text, "zero-denominator") };
    }
    value = rat(sign * (whole * denominator + numerator), denominator);
  } else {
    const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(source);
    if (fraction) {
      const numerator = BigInt(fraction[1] ?? "0");
      const denominator = BigInt(fraction[2] ?? "0");
      if (denominator === 0n) {
        return { ok: false, issue: parseIssue(text, "zero-denominator") };
      }
      value = rat(numerator, denominator);
    } else {
      const scientific = parseScientific(source);
      const mantissa = scientific?.mantissa ?? source;
      if (scientific && (scientific.exponent > MAX_EXPONENT || scientific.exponent < -MAX_EXPONENT)) {
        return { ok: false, issue: tooLongIssue("digits", text) };
      }
      const decimal = fractionFromDecimal(mantissa, style);
      if (!decimal) {
        return { ok: false, issue: parseIssue(text, "invalid-number") };
      }
      value = decimal.value;
      ambiguousInteger = decimal.ambiguousInteger;
      if (scientific) {
        const exponentFactor = 10n ** (scientific.exponent < 0n ? -scientific.exponent : scientific.exponent);
        value =
          scientific.exponent < 0n
            ? rat(value.n, value.d * exponentFactor)
            : rat(value.n * exponentFactor, value.d);
      }
    }
  }

  if (isPercent) value = rat(value.n, value.d * 100n);

  const readout =
    ambiguousInteger === undefined
      ? `Terbaca: ${exactReadout(value)}`
      : `Terbaca: ${normalized} (${numberWords(ambiguousInteger)})`;

  if (ambiguousInteger !== undefined) {
    const suggestion = style === "id" ? normalized.replace(".", ",") : normalized.replace(",", ".");
    return {
      ok: true,
      value,
      readout,
      notice: makeIssue(
        "I-NUMBER-AMBIGUOUS",
        { text: normalized, interpretedAs: ambiguousInteger.toString(), suggestion },
        "info",
        [{ label: `Maksudnya ${suggestion}`, patch: { value: suggestion } }],
      ),
    };
  }

  return { ok: true, value, readout };
}

export function parseList(text: string): ParseListResult {
  const normalized = normalizeText(text, true).replace(/(\d+)\s*\/\s*(\d+)/g, "$1/$2");
  if (normalized.length === 0) {
    return { ok: false, issue: parseIssue(text, "empty-list") };
  }

  const protectedMixed: string[] = [];
  const protectedText = normalized.replace(
    /(^|[\s;])([+-]?\d+)\s+(\d+\/\d+)(?=$|[\s;])/g,
    (_match, prefix: string, whole: string, fraction: string) => {
      const marker = `\u0000${protectedMixed.length}\u0000`;
      protectedMixed.push(`${whole} ${fraction}`);
      return `${prefix}${marker}`;
    },
  );
  const withoutSpacedCommas = protectedText.replace(/,\s+|\s+,/g, " ");
  const whitespaceSeparated = withoutSpacedCommas
    .split(/[;\s]+/u)
    .filter((part) => part.length > 0);

  const items: string[] = [];
  for (const token of whitespaceSeparated) {
    const cleaned = token.replace(/,$/u, "");
    if (cleaned.length === 0) continue;

    const unprotected = cleaned.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => {
      return protectedMixed[Number(index)] ?? "";
    });
    const hasComma = unprotected.includes(",");
    if (hasComma && !parseNumber(unprotected, "id").ok) {
      items.push(...unprotected.split(",").filter((part) => part.length > 0));
    } else {
      items.push(unprotected);
    }
  }

  if (items.length === 0) {
    return { ok: false, issue: parseIssue(text, "empty-list") };
  }
  if (items.length > MAX_LIST_ITEMS) {
    return { ok: false, issue: tooLongIssue("items", text) };
  }
  if (items.some((item) => digitCount(item) > MAX_DIGITS)) {
    return { ok: false, issue: tooLongIssue("digits", text) };
  }

  return { ok: true, value: items };
}
