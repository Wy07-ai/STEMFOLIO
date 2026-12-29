import type { NumberStyle, Rat } from "@kertas-folio/engine-types";
import { mul, rat, toDecimalString } from "./rational.js";
import { roundRat, roundSig } from "./round.js";

export interface FormatNumberOptions {
  style: NumberStyle;
  decimals: number;
  sci: boolean;
}

export interface ScientificValue {
  mantissa: string;
  exp: bigint;
}

const MAX_FORMAT_DECIMALS = 10_000;

function assertFormatDecimals(decimals: number): void {
  if (!Number.isSafeInteger(decimals) || decimals < 0 || decimals > MAX_FORMAT_DECIMALS) {
    throw new RangeError("Format decimals are outside the supported range.");
  }
}

function decimalOrder(r: Rat): bigint {
  const numerator = r.n < 0n ? -r.n : r.n;
  if (numerator === 0n) return 0n;

  const numeratorDigits = numerator.toString().length;
  const denominatorDigits = r.d.toString().length;
  let exponent = BigInt(numeratorDigits - denominatorDigits);
  if (exponent >= 0n) {
    if (numerator < r.d * 10n ** exponent) exponent -= 1n;
  } else if (numerator * 10n ** -exponent < r.d) {
    exponent -= 1n;
  }
  return exponent;
}

function scaleByPowerOfTen(r: Rat, exponent: bigint): Rat {
  if (exponent >= 0n) return rat(r.n * 10n ** exponent, r.d);
  return rat(r.n, r.d * 10n ** -exponent);
}

function groupThousands(integer: string, separator: string): string {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

function decimalString(
  r: Rat,
  decimals: number,
  style: NumberStyle,
  group: boolean,
): string {
  const rounded = roundRat(r, decimals, "half-up");
  const canonical = toDecimalString(rounded, decimals);
  const [whole = "0", fraction] = canonical.split(".");
  const negative = whole.startsWith("-");
  const unsignedWhole = negative ? whole.slice(1) : whole;
  const formattedWhole = group
    ? groupThousands(unsignedWhole, style === "id" ? "." : ",")
    : unsignedWhole;
  const sign = negative ? "-" : "";
  if (fraction === undefined) return `${sign}${formattedWhole}`;
  return `${sign}${formattedWhole}${style === "id" ? "," : "."}${fraction}`;
}

export function toScientific(r: Rat, digits: number): ScientificValue {
  assertFormatDecimals(digits);
  if (digits === 0) throw new RangeError("Scientific notation requires at least one digit.");
  if (r.n === 0n) {
    return { mantissa: toDecimalString(rat(0n), digits - 1), exp: 0n };
  }

  const rounded = roundSig(r, digits);
  const exponent = decimalOrder(rounded);
  const mantissa = scaleByPowerOfTen(rounded, -exponent);
  return {
    mantissa: toDecimalString(mantissa, digits - 1),
    exp: exponent,
  };
}

export function formatNumber(r: Rat, options: FormatNumberOptions): string {
  const { style, decimals, sci } = options;
  assertFormatDecimals(decimals);

  if (!sci) return decimalString(r, decimals, style, true);
  const scientific = toScientific(r, decimals + 1);
  const decimalSeparator = style === "id" ? "," : ".";
  const mantissa =
    decimalSeparator === "." ? scientific.mantissa : scientific.mantissa.replace(".", ",");
  return `${mantissa} × 10^${scientific.exp}`;
}

export function formatRupiah(r: Rat): string {
  const formatted = decimalString(r, 0, "id", true);
  return formatted.startsWith("-") ? `-Rp${formatted.slice(1)}` : `Rp${formatted}`;
}

export function formatPercent(r: Rat, decimals: number): string {
  return `${decimalString(mul(r, rat(100n)), decimals, "id", true)}%`;
}
