import { describe, expect, it } from "vitest";
import {
  addSurd,
  isDecimalFallback,
  mulSurd,
  rat,
  scale,
  simplify,
  sqrtInt,
  sqrtRat,
  toDecimal,
  toTex,
} from "../../src/index.js";

function exact(value: ReturnType<typeof sqrtInt>) {
  if (isDecimalFallback(value)) throw new Error("Expected an exact surd.");
  return value;
}

describe("surd simplification and arithmetic", () => {
  it("extracts square factors from integer radicands", () => {
    expect(toTex(exact(sqrtInt(72n)))).toBe("6\\sqrt{2}");
    expect(toTex(exact(sqrtInt(49n)))).toBe("7");
    expect(toTex(exact(sqrtInt(0n)))).toBe("0");
  });

  it("combines like terms and simplifies products", () => {
    const root50 = exact(sqrtInt(50n));
    const root18 = exact(sqrtInt(18n));
    const sum = addSurd(root50, root18);
    expect(isDecimalFallback(sum)).toBe(false);
    if (!isDecimalFallback(sum)) expect(toTex(sum)).toBe("8\\sqrt{2}");

    const product = mulSurd(exact(sqrtInt(2n)), exact(sqrtInt(8n)));
    expect(isDecimalFallback(product)).toBe(false);
    if (!isDecimalFallback(product)) expect(toTex(product)).toBe("4");
  });

  it("keeps rational square roots exact and handles rational scaling", () => {
    const quarterRoot = sqrtRat(rat(1n, 4n));
    expect(isDecimalFallback(quarterRoot)).toBe(false);
    if (!isDecimalFallback(quarterRoot)) expect(toTex(quarterRoot)).toBe("\\frac{1}{2}");

    const sixthRoot = sqrtRat(rat(2n, 3n));
    expect(isDecimalFallback(sixthRoot)).toBe(false);
    if (!isDecimalFallback(sixthRoot)) expect(toTex(sixthRoot)).toBe("\\frac{1}{3}\\sqrt{6}");

    const doubled = scale(exact(sqrtInt(2n)), rat(-3n, 2n));
    expect(isDecimalFallback(doubled)).toBe(false);
    if (!isDecimalFallback(doubled)) expect(toTex(doubled)).toBe("-\\frac{3}{2}\\sqrt{2}");
  });

  it("returns the decimal fallback above the radicand limit", () => {
    expect(sqrtInt(1_000_000_000_000_001n)).toEqual({
      kind: "decimal-fallback",
      reason: "radicand-too-large",
      radicand: 1_000_000_000_000_001n,
    });
  });

  it("handles a large prime radicand without floating-point factorization", () => {
    const largePrimeRoot = sqrtInt(1_000_000_007n);
    expect(isDecimalFallback(largePrimeRoot)).toBe(false);
    if (!isDecimalFallback(largePrimeRoot)) {
      expect(toTex(largePrimeRoot)).toBe("\\sqrt{1000000007}");
    }
  });

  it("approximates roots using BigInt integer square root", () => {
    expect(toDecimal(exact(sqrtInt(2n)), 10)).toBe("1.4142135624");
    expect(toDecimal(exact(sqrtInt(49n)), 3)).toBe("7.000");
    expect(toDecimal({ kind: "surd", terms: [] }, 4)).toBe("0.0000");
  });

  it("simplifies repeated radicals and removes zero coefficients", () => {
    const simplified = simplify({
      kind: "surd",
      terms: [
        { c: rat(1n), r: 12n },
        { c: rat(-2n), r: 3n },
        { c: rat(0n), r: 7n },
      ],
    });
    expect(isDecimalFallback(simplified)).toBe(false);
    if (!isDecimalFallback(simplified)) expect(simplified.terms).toEqual([]);
  });
});
