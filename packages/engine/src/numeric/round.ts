import type { RoundingMode, Rat } from "@kertas-folio/engine-types";
import { rat } from "./rational.js";

const MAX_DECIMAL_PLACES = 10_000;

function assertPlaces(places: number, allowNegative: boolean): void {
  if (
    !Number.isSafeInteger(places) ||
    (!allowNegative && places < 0) ||
    Math.abs(places) > MAX_DECIMAL_PLACES
  ) {
    throw new RangeError("Rounding precision is outside the supported range.");
  }
}

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function roundRat(r: Rat, decimals: number, mode: RoundingMode): Rat {
  assertPlaces(decimals, true);

  const scale = 10n ** BigInt(Math.abs(decimals));
  const scaledNumerator = decimals >= 0 ? absBigInt(r.n) * scale : absBigInt(r.n);
  const scaledDenominator = decimals >= 0 ? r.d : r.d * scale;
  let rounded = scaledNumerator / scaledDenominator;
  const remainder = scaledNumerator % scaledDenominator;
  const comparison = remainder * 2n - scaledDenominator;

  if (mode === "up" && remainder !== 0n) {
    rounded += 1n;
  } else if (mode === "half-up" && comparison >= 0n) {
    rounded += 1n;
  } else if (
    mode === "half-even" &&
    (comparison > 0n || (comparison === 0n && rounded % 2n !== 0n))
  ) {
    rounded += 1n;
  }

  const signed = r.n < 0n ? -rounded : rounded;
  return decimals >= 0 ? rat(signed, scale) : rat(signed * scale);
}

function decimalOrder(r: Rat): bigint {
  const numerator = absBigInt(r.n);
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

export function roundSig(r: Rat, significantDigits: number): Rat {
  assertPlaces(significantDigits, false);
  if (significantDigits === 0) {
    throw new RangeError("Significant digits must be greater than zero.");
  }
  if (r.n === 0n) return rat(0n);

  const places = BigInt(significantDigits - 1) - decimalOrder(r);
  return roundRat(r, Number(places), "half-up");
}
