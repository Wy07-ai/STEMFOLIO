import type { ExactValue, Rat as RatContract } from "@kertas-folio/engine-types";

export type Rat = RatContract;

export interface DivisionByZeroError {
  code: "DIVISION_BY_ZERO";
}

export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export type RationalResult = Result<Rat, DivisionByZeroError>;

export type SerializedRat = {
  kind: "rat";
  n: string;
  d: string;
};

export type SerializedExactValue =
  | SerializedRat
  | {
      kind: "surd";
      terms: Array<{ c: { n: string; d: string }; r: string }>;
    }
  | { kind: "pi"; c: { n: string; d: string } }
  | { kind: "dec"; v: string; prec: number };

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function gcd(a: bigint, b: bigint): bigint {
  let left = absBigInt(a);
  let right = absBigInt(b);

  while (right !== 0n) {
    [left, right] = [right, left % right];
  }

  return left;
}

export function rat(n: bigint, d = 1n): Rat {
  if (d === 0n) {
    throw new RangeError("A rational denominator cannot be zero.");
  }

  const sign = d < 0n ? -1n : 1n;
  const divisor = gcd(n, d);
  return {
    n: (n / divisor) * sign,
    d: absBigInt(d) / divisor,
  };
}

export function fromInt(value: bigint): Rat {
  return { n: value, d: 1n };
}

export function add(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function sub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function mul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}

export function div(a: Rat, b: Rat): RationalResult {
  if (b.n === 0n) {
    return { ok: false, error: { code: "DIVISION_BY_ZERO" } };
  }

  return { ok: true, value: rat(a.n * b.d, a.d * b.n) };
}

export function neg(value: Rat): Rat {
  return { n: -value.n, d: value.d };
}

export function abs(value: Rat): Rat {
  return { n: absBigInt(value.n), d: value.d };
}

export function cmp(a: Rat, b: Rat): -1 | 0 | 1 {
  const difference = a.n * b.d - b.n * a.d;
  if (difference < 0n) return -1;
  if (difference > 0n) return 1;
  return 0;
}

export function eq(a: Rat, b: Rat): boolean {
  return cmp(a, b) === 0;
}

export function floor(value: Rat): bigint {
  const quotient = value.n / value.d;
  return value.n < 0n && value.n % value.d !== 0n ? quotient - 1n : quotient;
}

export function ceil(value: Rat): bigint {
  const quotient = value.n / value.d;
  return value.n > 0n && value.n % value.d !== 0n ? quotient + 1n : quotient;
}

export function powInt(value: Rat, exponent: bigint): Rat {
  if (exponent === 0n) return fromInt(1n);
  if (exponent < 0n && value.n === 0n) {
    throw new RangeError("Zero cannot be raised to a negative power.");
  }

  let remaining = absBigInt(exponent);
  let factor = value;
  let result = fromInt(1n);

  while (remaining > 0n) {
    if (remaining % 2n === 1n) result = mul(result, factor);
    remaining /= 2n;
    if (remaining > 0n) factor = mul(factor, factor);
  }

  if (exponent < 0n) {
    const reciprocal = div(fromInt(1n), result);
    if (!reciprocal.ok) {
      throw new RangeError("Zero cannot be raised to a negative power.");
    }
    return reciprocal.value;
  }

  return result;
}

export function isInteger(value: Rat): boolean {
  return value.d === 1n;
}

function assertDigits(digits: number): void {
  if (!Number.isSafeInteger(digits) || digits < 0) {
    throw new RangeError("Decimal digits must be a non-negative safe integer.");
  }
}

export function toDecimalString(value: Rat, digits: number): string {
  assertDigits(digits);

  const scale = 10n ** BigInt(digits);
  const scaledNumerator = absBigInt(value.n) * scale;
  let rounded = scaledNumerator / value.d;
  const remainder = scaledNumerator % value.d;
  if (remainder * 2n >= value.d) rounded += 1n;

  const whole = rounded / scale;
  const negative = value.n < 0n && rounded !== 0n ? "-" : "";
  if (digits === 0) return `${negative}${whole}`;

  const fractional = (rounded % scale).toString().padStart(digits, "0");
  return `${negative}${whole}.${fractional}`;
}

export function serialize(value: Rat | ExactValue): SerializedExactValue {
  if ("n" in value) {
    return { kind: "rat", n: value.n.toString(), d: value.d.toString() };
  }

  switch (value.kind) {
    case "surd":
      return {
        kind: "surd",
        terms: value.terms.map(({ c, r }) => ({
          c: { n: c.n.toString(), d: c.d.toString() },
          r: r.toString(),
        })),
      };
    case "pi":
      return {
        kind: "pi",
        c: { n: value.c.n.toString(), d: value.c.d.toString() },
      };
    case "dec":
      return { kind: "dec", v: value.v, prec: value.prec };
  }
}

function readIntegerString(value: unknown, field: string): bigint {
  if (typeof value !== "string" || !/^-?\d+$/.test(value)) {
    throw new TypeError(`Invalid serialized integer at "${field}".`);
  }
  return BigInt(value);
}

function readRat(value: unknown): Rat {
  if (typeof value !== "object" || value === null || !("n" in value) || !("d" in value)) {
    throw new TypeError("Invalid serialized rational.");
  }

  const serialized = value as { n: unknown; d: unknown };
  return rat(
    readIntegerString(serialized.n, "n"),
    readIntegerString(serialized.d, "d"),
  );
}

export function revive(value: unknown): Rat {
  if (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    value.kind === "rat"
  ) {
    return readRat(value);
  }
  return readRat(value);
}

export function reviveExact(value: unknown): ExactValue {
  if (typeof value !== "object" || value === null || !("kind" in value)) {
    throw new TypeError("Invalid serialized exact value.");
  }

  const serialized = value as Record<string, unknown>;
  switch (serialized.kind) {
    case "rat": {
      const restored = readRat(serialized);
      return { kind: "rat", n: restored.n, d: restored.d };
    }
    case "surd": {
      if (!Array.isArray(serialized.terms)) {
        throw new TypeError("Invalid serialized surd terms.");
      }
      return {
        kind: "surd",
        terms: serialized.terms.map((term) => {
          if (typeof term !== "object" || term === null || !("c" in term) || !("r" in term)) {
            throw new TypeError("Invalid serialized surd term.");
          }
          const coefficient = readRat(term.c);
          const radicand = readIntegerString(term.r, "r");
          return { c: coefficient, r: radicand };
        }),
      };
    }
    case "pi":
      return { kind: "pi", c: readRat(serialized.c) };
    case "dec":
      if (typeof serialized.v !== "string" || typeof serialized.prec !== "number") {
        throw new TypeError("Invalid serialized decimal.");
      }
      return { kind: "dec", v: serialized.v, prec: serialized.prec };
    default:
      throw new TypeError("Unknown serialized exact value kind.");
  }
}
