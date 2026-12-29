import { describe, expect, it } from "vitest";
import type { RoundingMode, Rat } from "@kertas-folio/engine-types";
import {
  formatNumber,
  formatPercent,
  formatRupiah,
  rat,
  roundRat,
  roundSig,
  toScientific,
} from "../../src/index.js";

interface RoundCase {
  name: string;
  n: bigint;
  d?: bigint;
  decimals: number;
  mode: RoundingMode;
  expectedN: bigint;
  expectedD?: bigint;
}

const cases: RoundCase[] = [
  { name: "half-up +2.5", n: 5n, d: 2n, decimals: 0, mode: "half-up", expectedN: 3n },
  { name: "half-up -2.5", n: -5n, d: 2n, decimals: 0, mode: "half-up", expectedN: -3n },
  { name: "half-up +0.5", n: 1n, d: 2n, decimals: 0, mode: "half-up", expectedN: 1n },
  { name: "half-up -0.5", n: -1n, d: 2n, decimals: 0, mode: "half-up", expectedN: -1n },
  { name: "half-up +2.49", n: 249n, d: 100n, decimals: 0, mode: "half-up", expectedN: 2n },
  { name: "half-up -2.49", n: -249n, d: 100n, decimals: 0, mode: "half-up", expectedN: -2n },
  { name: "half-up +1.5", n: 3n, d: 2n, decimals: 0, mode: "half-up", expectedN: 2n },
  { name: "half-up -1.5", n: -3n, d: 2n, decimals: 0, mode: "half-up", expectedN: -2n },
  { name: "half-up zero", n: 0n, decimals: 0, mode: "half-up", expectedN: 0n },
  { name: "half-up small positive", n: 5n, d: 1_000n, decimals: 2, mode: "half-up", expectedN: 1n, expectedD: 100n },
  { name: "half-up small negative", n: -5n, d: 1_000n, decimals: 2, mode: "half-up", expectedN: -1n, expectedD: 100n },
  { name: "half-up large negative places", n: 1_234n, decimals: -2, mode: "half-up", expectedN: 1_200n },

  { name: "down +2.9", n: 29n, d: 10n, decimals: 0, mode: "down", expectedN: 2n },
  { name: "down -2.9", n: -29n, d: 10n, decimals: 0, mode: "down", expectedN: -2n },
  { name: "down +0.9", n: 9n, d: 10n, decimals: 0, mode: "down", expectedN: 0n },
  { name: "down -0.9", n: -9n, d: 10n, decimals: 0, mode: "down", expectedN: 0n },
  { name: "down +2", n: 2n, decimals: 0, mode: "down", expectedN: 2n },
  { name: "down -2", n: -2n, decimals: 0, mode: "down", expectedN: -2n },
  { name: "down +2.5", n: 5n, d: 2n, decimals: 0, mode: "down", expectedN: 2n },
  { name: "down -2.5", n: -5n, d: 2n, decimals: 0, mode: "down", expectedN: -2n },
  { name: "down +1234 to hundreds", n: 1_234n, decimals: -2, mode: "down", expectedN: 1_200n },
  { name: "down -1234 to hundreds", n: -1_234n, decimals: -2, mode: "down", expectedN: -1_200n },

  { name: "up +2.1", n: 21n, d: 10n, decimals: 0, mode: "up", expectedN: 3n },
  { name: "up -2.1", n: -21n, d: 10n, decimals: 0, mode: "up", expectedN: -3n },
  { name: "up +0.1", n: 1n, d: 10n, decimals: 0, mode: "up", expectedN: 1n },
  { name: "up -0.1", n: -1n, d: 10n, decimals: 0, mode: "up", expectedN: -1n },
  { name: "up +2", n: 2n, decimals: 0, mode: "up", expectedN: 2n },
  { name: "up -2", n: -2n, decimals: 0, mode: "up", expectedN: -2n },
  { name: "up +2.5", n: 5n, d: 2n, decimals: 0, mode: "up", expectedN: 3n },
  { name: "up -2.5", n: -5n, d: 2n, decimals: 0, mode: "up", expectedN: -3n },
  { name: "up +1201 to hundreds", n: 1_201n, decimals: -2, mode: "up", expectedN: 1_300n },
  { name: "up -1201 to hundreds", n: -1_201n, decimals: -2, mode: "up", expectedN: -1_300n },

  { name: "half-even +2.5", n: 5n, d: 2n, decimals: 0, mode: "half-even", expectedN: 2n },
  { name: "half-even +3.5", n: 7n, d: 2n, decimals: 0, mode: "half-even", expectedN: 4n },
  { name: "half-even -2.5", n: -5n, d: 2n, decimals: 0, mode: "half-even", expectedN: -2n },
  { name: "half-even -3.5", n: -7n, d: 2n, decimals: 0, mode: "half-even", expectedN: -4n },
  { name: "half-even +2.6", n: 26n, d: 10n, decimals: 0, mode: "half-even", expectedN: 3n },
  { name: "half-even -2.6", n: -26n, d: 10n, decimals: 0, mode: "half-even", expectedN: -3n },
  { name: "half-even +2.4", n: 24n, d: 10n, decimals: 0, mode: "half-even", expectedN: 2n },
  { name: "half-even -2.4", n: -24n, d: 10n, decimals: 0, mode: "half-even", expectedN: -2n },
  { name: "half-even zero", n: 0n, decimals: 0, mode: "half-even", expectedN: 0n },
  { name: "half-even five to tens", n: 5n, decimals: -1, mode: "half-even", expectedN: 0n },
];

const asRat = (n: bigint, d = 1n): Rat => rat(n, d);

describe("roundRat", () => {
  it.each(cases)("$name", ({ n, d = 1n, decimals, mode, expectedN, expectedD = 1n }) => {
    expect(roundRat(asRat(n, d), decimals, mode)).toEqual(asRat(expectedN, expectedD));
  });

  it("rounds positive and negative decimal places without floating point", () => {
    expect(roundRat(rat(2_469_135n, 200n), 2, "half-up")).toEqual(rat(308_642n, 25n));
    expect(roundRat(rat(-2_469_135n, 200n), 2, "half-up")).toEqual(rat(-308_642n, 25n));
  });
});

describe("significant digits and scientific notation", () => {
  it("rounds to the requested significant digits", () => {
    expect(roundSig(rat(12_345n), 3)).toEqual(rat(12_300n));
    expect(roundSig(rat(1_234_567n), 3)).toEqual(rat(1_230_000n));
    expect(roundSig(rat(12_345n, 1_000_000n), 3)).toEqual(rat(123n, 10_000n));
    expect(roundSig(rat(-9_999n, 1_000n), 3)).toEqual(rat(-10n));
    expect(roundSig(rat(0n), 4)).toEqual(rat(0n));
  });

  it("normalizes mantissas and adjusts exponents after rounding", () => {
    expect(toScientific(rat(12_345n), 3)).toEqual({ mantissa: "1.23", exp: 4n });
    expect(toScientific(rat(-1n, 10n ** 20n), 4)).toEqual({
      mantissa: "-1.000",
      exp: -20n,
    });
    expect(toScientific(rat(9_999n, 1_000n), 3)).toEqual({
      mantissa: "1.00",
      exp: 1n,
    });
    expect(toScientific(rat(0n), 3)).toEqual({ mantissa: "0.00", exp: 0n });
  });
});

describe("number formatting", () => {
  it("uses explicit Indonesian and international separators", () => {
    const value = rat(2_469n, 2n);
    expect(formatNumber(value, { style: "id", decimals: 1, sci: false })).toBe("1.234,5");
    expect(formatNumber(value, { style: "intl", decimals: 1, sci: false })).toBe("1,234.5");
  });

  it("formats rupiah, percentages, and scientific output", () => {
    expect(formatRupiah(rat(25_000n))).toBe("Rp25.000");
    expect(formatRupiah(rat(-25_000n))).toBe("-Rp25.000");
    expect(formatPercent(rat(1n, 8n), 1)).toBe("12,5%");
    expect(formatNumber(rat(12_345n), { style: "id", decimals: 2, sci: true })).toBe(
      "1,23 × 10^4",
    );
    expect(formatNumber(rat(0n), { style: "intl", decimals: 2, sci: true })).toBe(
      "0.00 × 10^0",
    );
  });

  it("formats large and tiny values with deterministic grouping", () => {
    expect(formatNumber(rat(10n ** 60n), { style: "id", decimals: 0, sci: false })).toBe(
      "1.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000.000",
    );
    expect(formatNumber(rat(1n, 10n ** 8n), { style: "intl", decimals: 3, sci: true })).toBe(
      "1.000 × 10^-8",
    );
  });
});
