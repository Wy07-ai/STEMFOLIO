import fc from "fast-check";
import type { ExactValue } from "@kertas-folio/engine-types";
import { describe, expect, it } from "vitest";
import {
  abs,
  add,
  ceil,
  cmp,
  div,
  eq,
  floor,
  fromInt,
  gcd,
  isInteger,
  mul,
  neg,
  powInt,
  rat,
  revive,
  reviveExact,
  serialize,
  sub,
  toDecimalString,
} from "../../src/numeric/rational.js";

const integer = fc.bigInt({ min: -1_000_000n, max: 1_000_000n });
const rational = fc
  .tuple(integer, fc.bigInt({ min: 1n, max: 1_000_000n }))
  .map(([n, d]) => rat(n, d));

describe("rational arithmetic", () => {
  it("normalizes signs, common factors, and zero", () => {
    expect(rat(42n, -56n)).toEqual({ n: -3n, d: 4n });
    expect(rat(0n, -56n)).toEqual({ n: 0n, d: 1n });
    expect(gcd(-42n, 56n)).toBe(14n);
    expect(() => rat(1n, 0n)).toThrow(RangeError);
  });

  it("uses exact arithmetic for reference cases, including 60-digit values", () => {
    expect(add(rat(1n, 3n), rat(1n, 6n))).toEqual(rat(1n, 2n));
    expect(add(rat(1n, 10n), rat(2n, 10n))).toEqual(rat(3n, 10n));
    expect(add(rat(10n ** 60n, 1n), fromInt(1n))).toEqual({
      n: 10n ** 60n + 1n,
      d: 1n,
    });
  });

  it("returns a typed error when dividing by zero", () => {
    expect(div(rat(3n, 7n), fromInt(0n))).toEqual({
      ok: false,
      error: { code: "DIVISION_BY_ZERO" },
    });
  });

  it("compares, rounds, and formats negative values exactly", () => {
    expect(cmp(rat(-1n, 2n), rat(-2n, 3n))).toBe(1);
    expect(eq(rat(8n, -12n), rat(-2n, 3n))).toBe(true);
    expect(floor(rat(-7n, 3n))).toBe(-3n);
    expect(ceil(rat(-7n, 3n))).toBe(-2n);
    expect(toDecimalString(rat(-1n, 8n), 2)).toBe("-0.13");
    expect(toDecimalString(rat(1n, 8n), 2)).toBe("0.13");
  });

  it("supports sign, integer, and integer powers", () => {
    expect(neg(rat(2n, 3n))).toEqual(rat(-2n, 3n));
    expect(abs(rat(-2n, 3n))).toEqual(rat(2n, 3n));
    expect(isInteger(rat(12n, 4n))).toBe(true);
    expect(powInt(rat(-2n, 3n), 3n)).toEqual(rat(-8n, 27n));
    expect(powInt(rat(2n, 3n), -2n)).toEqual(rat(9n, 4n));
  });

  it("satisfies rational algebra laws", () => {
    fc.assert(
      fc.property(rational, rational, (a, b) => eq(add(a, b), add(b, a))),
      { numRuns: 1_000 },
    );
    fc.assert(
      fc.property(rational, rational, rational, (a, b, c) =>
        eq(add(add(a, b), c), add(a, add(b, c))),
      ),
      { numRuns: 1_000 },
    );
    fc.assert(
      fc.property(rational, rational, rational, (a, b, c) =>
        eq(mul(a, add(b, c)), add(mul(a, b), mul(a, c))),
      ),
      { numRuns: 1_000 },
    );
    fc.assert(
      fc.property(rational, (a) => eq(sub(a, a), fromInt(0n))),
      { numRuns: 1_000 },
    );
    fc.assert(
      fc.property(rational.filter((a) => a.n !== 0n), (a) => {
        const quotient = div(a, a);
        return quotient.ok && eq(quotient.value, fromInt(1n));
      }),
      { numRuns: 1_000 },
    );
  });

  it("round-trips JSON-safe serialized rational and ExactValue", () => {
    const value = rat(-22n, 7n);
    const serialized = serialize(value);
    const parsed: unknown = JSON.parse(JSON.stringify(serialized));
    expect(parsed).toEqual({
      kind: "rat",
      n: "-22",
      d: "7",
    });
    expect(revive(parsed)).toEqual(value);
    expect(reviveExact(parsed)).toEqual({
      kind: "rat",
      n: -22n,
      d: 7n,
    });
  });

  it("serializes and revives every ExactValue variant", () => {
    const values: ExactValue[] = [
      { kind: "surd", terms: [{ c: rat(3n, 2n), r: 5n }] },
      { kind: "pi", c: rat(-22n, 7n) },
      { kind: "dec", v: "0.125", prec: 34 },
    ];

    for (const value of values) {
      const parsed: unknown = JSON.parse(JSON.stringify(serialize(value)));
      expect(reviveExact(parsed)).toEqual(value);
    }
  });
});
