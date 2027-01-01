import type { NumberStyle, Rat } from "@mipafolio/engine-types";
import { formatNumber } from "./format.js";
import { rat } from "./rational.js";

export interface DisplayNumber {
  /** Bentuk desimal tanpa nol di belakang. */
  text: string;
  /** true bila `text` hasil pembulatan (tulis dengan tanda ≈). */
  approx: boolean;
}

export function displayNumber(
  value: Rat,
  style: NumberStyle,
  decimals = 10,
): DisplayNumber {
  const separator = style === "id" ? "," : ".";
  let text = formatNumber(value, { style, decimals, sci: false });
  if (text.includes(separator)) {
    text = text.replace(/0+$/, "");
    if (text.endsWith(separator)) text = text.slice(0, -1);
  }
  const scale = 10n ** BigInt(decimals);
  const exact = rat(value.n * scale, value.d).d === 1n;
  if (!exact && (text === "0" || text === "-0")) {
    return {
      text: formatNumber(value, { style, decimals: 4, sci: true }),
      approx: true,
    };
  }
  return { text, approx: !exact };
}
