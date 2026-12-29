import type { ExactValue, Rat } from "@kertas-folio/engine-types";
import { add, mul, rat, toDecimalString } from "./rational.js";

export type Surd = Extract<ExactValue, { kind: "surd" }>;

export interface DecimalFallback {
  kind: "decimal-fallback";
  reason: "radicand-too-large";
  radicand: bigint;
}

export type SurdResult = Surd | DecimalFallback;

const MAX_RADICAND = 1_000_000_000_000_000n;
const MAX_DECIMAL_DIGITS = 10_000;
const MILLER_RABIN_BASES = [
  2n,
  325n,
  9_375n,
  28_178n,
  450_775n,
  9_780_504n,
  1_795_265_022n,
];

const tex = (strings: TemplateStringsArray, ...values: string[]): string =>
  String.raw(strings, ...values);

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let left = absBigInt(a);
  let right = absBigInt(b);
  while (right !== 0n) {
    [left, right] = [right, left % right];
  }
  return left;
}

function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  let factor = base % modulus;
  let remaining = exponent;
  let result = 1n;
  while (remaining > 0n) {
    if (remaining % 2n === 1n) result = (result * factor) % modulus;
    remaining /= 2n;
    factor = (factor * factor) % modulus;
  }
  return result;
}

function isPrime(value: bigint): boolean {
  if (value < 2n) return false;
  for (const prime of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    if (value === prime) return true;
    if (value % prime === 0n) return false;
  }

  let oddPart = value - 1n;
  let powersOfTwo = 0n;
  while (oddPart % 2n === 0n) {
    oddPart /= 2n;
    powersOfTwo += 1n;
  }

  for (const base of MILLER_RABIN_BASES) {
    if (base % value === 0n) continue;
    let witness = modPow(base, oddPart, value);
    if (witness === 1n || witness === value - 1n) continue;

    let passed = false;
    for (let round = 1n; round < powersOfTwo; round += 1n) {
      witness = (witness * witness) % value;
      if (witness === value - 1n) {
        passed = true;
        break;
      }
    }
    if (!passed) return false;
  }
  return true;
}

function pollardRho(value: bigint): bigint {
  if (value % 2n === 0n) return 2n;
  if (value % 3n === 0n) return 3n;

  for (let constant = 1n; ; constant += 1n) {
    let x = 2n;
    let y = 2n;
    let divisor = 1n;
    let iterations = 0;
    while (divisor === 1n && iterations < 100_000) {
      x = (x * x + constant) % value;
      y = (y * y + constant) % value;
      y = (y * y + constant) % value;
      divisor = gcdBigInt(x - y, value);
      iterations += 1;
    }
    if (divisor > 1n && divisor < value) return divisor;
  }
}

function factorInto(value: bigint, factors: Map<bigint, bigint>): void {
  if (value === 1n) return;
  if (isPrime(value)) {
    factors.set(value, (factors.get(value) ?? 0n) + 1n);
    return;
  }

  const divisor = pollardRho(value);
  factorInto(divisor, factors);
  factorInto(value / divisor, factors);
}

function squareFreeParts(value: bigint): { outside: bigint; inside: bigint } {
  const factors = new Map<bigint, bigint>();
  factorInto(value, factors);

  let outside = 1n;
  let inside = 1n;
  for (const [prime, multiplicity] of factors) {
    outside *= prime ** (multiplicity / 2n);
    if (multiplicity % 2n !== 0n) inside *= prime;
  }
  return { outside, inside };
}

function fallback(radicand: bigint): DecimalFallback {
  return { kind: "decimal-fallback", reason: "radicand-too-large", radicand };
}

function compareBigInt(a: bigint, b: bigint): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function isDecimalFallback(value: SurdResult): value is DecimalFallback {
  return value.kind === "decimal-fallback";
}

export function sqrtInt(n: bigint): SurdResult {
  if (n < 0n) throw new RangeError("A real square root cannot have a negative radicand.");
  if (n > MAX_RADICAND) return fallback(n);
  if (n === 0n) return { kind: "surd", terms: [] };

  const { outside, inside } = squareFreeParts(n);
  return { kind: "surd", terms: [{ c: rat(outside), r: inside }] };
}

function integerSqrt(value: bigint): bigint {
  if (value < 0n) throw new RangeError("Integer square root requires a non-negative value.");
  if (value < 2n) return value;

  const bitLength = BigInt(value.toString(2).length);
  let estimate = 1n << ((bitLength + 1n) / 2n);
  while (true) {
    const next = (estimate + value / estimate) / 2n;
    if (next >= estimate) return estimate;
    estimate = next;
  }
}

function exactIntegerSqrt(value: bigint): bigint | null {
  const root = integerSqrt(value);
  return root * root === value ? root : null;
}

export function sqrtRat(value: Rat): SurdResult {
  if (value.n < 0n) throw new RangeError("A real square root cannot have a negative radicand.");
  if (value.n === 0n) return { kind: "surd", terms: [] };
  if (value.n > MAX_RADICAND) return fallback(value.n);
  if (value.d > MAX_RADICAND) return fallback(value.d);

  const numeratorRoot = exactIntegerSqrt(value.n);
  const denominatorRoot = exactIntegerSqrt(value.d);
  if (numeratorRoot !== null && denominatorRoot !== null) {
    return {
      kind: "surd",
      terms: [{ c: rat(numeratorRoot, denominatorRoot), r: 1n }],
    };
  }

  const numeratorParts = squareFreeParts(value.n);
  const denominatorParts = squareFreeParts(value.d);
  const radicand = numeratorParts.inside * denominatorParts.inside;
  if (radicand > MAX_RADICAND) return fallback(radicand);

  return {
    kind: "surd",
    terms: [
      {
        c: rat(
          numeratorParts.outside,
          denominatorParts.outside * denominatorParts.inside,
        ),
        r: radicand,
      },
    ],
  };
}

export function simplify(value: Surd): SurdResult {
  const coefficients = new Map<bigint, Rat>();

  for (const term of value.terms) {
    if (term.c.n === 0n) continue;
    if (term.r < 0n) throw new RangeError("A real surd cannot have a negative radicand.");
    if (term.r > MAX_RADICAND) return fallback(term.r);
    if (term.r === 0n) continue;

    const { outside, inside } = squareFreeParts(term.r);
    const coefficient = mul(term.c, rat(outside));
    coefficients.set(
      inside,
      add(coefficients.get(inside) ?? rat(0n), coefficient),
    );
  }

  const terms = [...coefficients.entries()]
    .filter(([, coefficient]) => coefficient.n !== 0n)
    .sort(([left], [right]) => compareBigInt(left, right))
    .map(([r, c]) => ({ c, r }));

  return { kind: "surd", terms };
}

export function addSurd(left: Surd, right: Surd): SurdResult {
  return simplify({ kind: "surd", terms: [...left.terms, ...right.terms] });
}

export function scale(value: Surd, coefficient: Rat): SurdResult {
  return simplify({
    kind: "surd",
    terms: value.terms.map((term) => ({ c: mul(coefficient, term.c), r: term.r })),
  });
}

export function mulSurd(left: Surd, right: Surd): SurdResult {
  const simplifiedLeft = simplify(left);
  if (isDecimalFallback(simplifiedLeft)) return simplifiedLeft;
  const simplifiedRight = simplify(right);
  if (isDecimalFallback(simplifiedRight)) return simplifiedRight;

  const terms: Surd["terms"] = [];
  for (const leftTerm of simplifiedLeft.terms) {
    for (const rightTerm of simplifiedRight.terms) {
      const common = gcdBigInt(leftTerm.r, rightTerm.r);
      const radicand = (leftTerm.r / common) * (rightTerm.r / common);
      if (radicand > MAX_RADICAND) return fallback(radicand);

      terms.push({
        c: mul(mul(leftTerm.c, rightTerm.c), rat(common)),
        r: radicand,
      });
    }
  }
  return simplify({ kind: "surd", terms });
}

function coefficientTex(coefficient: Rat): string {
  const sign = coefficient.n < 0n ? "-" : "";
  const numerator = absBigInt(coefficient.n).toString();
  if (coefficient.d === 1n) return `${sign}${numerator}`;
  return tex`${sign}\frac{${numerator}}{${coefficient.d.toString()}}`;
}

function termTex({ c, r }: Surd["terms"][number]): string {
  if (r === 1n) return coefficientTex(c);
  const negative = c.n < 0n;
  const unitCoefficient = absBigInt(c.n) === c.d;
  const coefficient = unitCoefficient ? "" : coefficientTex({ n: absBigInt(c.n), d: c.d });
  const sign = negative ? "-" : "";
  return tex`${sign}${coefficient}\sqrt{${r.toString()}}`;
}

export function toTex(value: Surd): string {
  const simplified = simplify(value);
  if (isDecimalFallback(simplified)) {
    throw new RangeError("Surd radicand exceeds the exact simplification limit.");
  }
  if (simplified.terms.length === 0) return tex`0`;

  let output = "";
  for (const [index, term] of simplified.terms.entries()) {
    const rendered = termTex(term);
    if (index === 0) {
      output = rendered;
    } else if (rendered.startsWith("-")) {
      output += tex`${rendered}`;
    } else {
      output += tex`+${rendered}`;
    }
  }
  return output;
}

export function toDecimal(value: Surd, digits: number): string {
  if (!Number.isSafeInteger(digits) || digits < 0 || digits > MAX_DECIMAL_DIGITS) {
    throw new RangeError("Decimal digits are outside the supported range.");
  }

  const simplified = simplify(value);
  if (isDecimalFallback(simplified)) {
    throw new RangeError("Surd radicand exceeds the exact simplification limit.");
  }

  const coefficientDigits = simplified.terms.reduce(
    (total, { c }) => total + absBigInt(c.n).toString().length,
    0,
  );
  const guardDigits = coefficientDigits + simplified.terms.length.toString().length + 8;
  const precision = digits + guardDigits;
  const scaleFactor = 10n ** BigInt(precision);
  let sum = rat(0n);
  for (const { c, r } of simplified.terms) {
    const scaledRoot = integerSqrt(r * scaleFactor * scaleFactor);
    const approximateRoot = rat(scaledRoot, scaleFactor);
    sum = add(sum, mul(c, approximateRoot));
  }
  return toDecimalString(sum, digits);
}
