import type { Rat } from "@mipafolio/engine-types";
import { add, div, mul, neg, powInt, rat, sub } from "../numeric/rational.js";

export type CalcErrorCode =
  "E-EMPTY" | "E-PARSE" | "E-DIV-ZERO" | "E-TOO-LONG" | "E-POW";
export type CalcResult =
  { ok: true; value: Rat } | { ok: false; code: CalcErrorCode };

const MAX_LENGTH = 200;
const MAX_EXPONENT = 1000n;
const MAX_RESULT_DIGITS = 5000;

class CalcError extends Error {
  constructor(readonly code: CalcErrorCode) {
    super(code);
  }
}

interface Term {
  value: Rat;
  /** Term berupa persen murni, mis. `10%` pada `200+10%`. */
  percent: boolean;
}

function tokenize(source: string): string[] {
  const normalized = source
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/,/g, ".");
  const pattern = /\s*(\d+(?:\.\d*)?|\.\d+|ANS|[-+*/^()%])\s*/y;
  const tokens: string[] = [];
  while (pattern.lastIndex < normalized.length) {
    const match = pattern.exec(normalized);
    if (!match?.[1]) throw new CalcError("E-PARSE");
    tokens.push(match[1]);
  }
  return tokens;
}

function guard(value: Rat): Rat {
  const size = value.n.toString().length + value.d.toString().length;
  if (size > MAX_RESULT_DIGITS) throw new CalcError("E-TOO-LONG");
  return value;
}

/** Kalkulator dasar eksak (tanpa eval). Fungsi ilmiah menyusul di P-035–P-037. */
export function evaluate(source: string, ans: Rat | null = null): CalcResult {
  try {
    if (source.trim() === "") return { ok: false, code: "E-EMPTY" };
    if (source.length > MAX_LENGTH) return { ok: false, code: "E-TOO-LONG" };
    const tokens = tokenize(source);
    let position = 0;
    const peek = () => tokens[position];
    const next = () => tokens[position++];

    const expression = (): Rat => {
      let total = term().value;
      while (peek() === "+" || peek() === "-") {
        const operator = next();
        const right = term();
        const value = right.percent ? mul(total, right.value) : right.value;
        total = guard(operator === "+" ? add(total, value) : sub(total, value));
      }
      return total;
    };

    const term = (): Term => {
      let result = unary();
      for (;;) {
        const token = peek();
        if (token === "*" || token === "/") {
          next();
          const right = unary().value;
          if (token === "*")
            result = { value: guard(mul(result.value, right)), percent: false };
          else {
            const quotient = div(result.value, right);
            if (!quotient.ok) throw new CalcError("E-DIV-ZERO");
            result = { value: guard(quotient.value), percent: false };
          }
        } else if (token === "(" || token === "ANS") {
          result = {
            value: guard(mul(result.value, unary().value)),
            percent: false,
          };
        } else return result;
      }
    };

    const unary = (): Term => {
      if (peek() === "-" || peek() === "+") {
        const sign = next();
        const inner = unary();
        return sign === "-" ? { ...inner, value: neg(inner.value) } : inner;
      }
      return power();
    };

    const power = (): Term => {
      const base = postfix();
      if (peek() !== "^") return base;
      next();
      const exponent = unary().value;
      if (
        exponent.d !== 1n ||
        exponent.n > MAX_EXPONENT ||
        exponent.n < -MAX_EXPONENT
      ) {
        throw new CalcError("E-POW");
      }
      if (base.value.n === 0n && exponent.n < 0n)
        throw new CalcError("E-DIV-ZERO");
      const size = BigInt(
        base.value.n.toString().length + base.value.d.toString().length,
      );
      const magnitude = exponent.n < 0n ? -exponent.n : exponent.n;
      if (size * magnitude > BigInt(MAX_RESULT_DIGITS) * 2n)
        throw new CalcError("E-TOO-LONG");
      return { value: guard(powInt(base.value, exponent.n)), percent: false };
    };

    const postfix = (): Term => {
      let result: Term = { value: primary(), percent: false };
      while (peek() === "%") {
        next();
        result = { value: mul(result.value, rat(1n, 100n)), percent: true };
      }
      return result;
    };

    const primary = (): Rat => {
      const token = next();
      if (token === "ANS") {
        if (!ans) throw new CalcError("E-PARSE");
        return ans;
      }
      if (token === "(") {
        const inner = expression();
        // Kurung tutup yang kurang di akhir ditutup otomatis (MDD 7.2).
        if (peek() === ")") next();
        else if (peek() !== undefined) throw new CalcError("E-PARSE");
        return inner;
      }
      if (token === undefined || !/^[\d.]/.test(token))
        throw new CalcError("E-PARSE");
      const [whole = "", fraction = ""] = token.split(".");
      return rat(
        BigInt(`${whole}${fraction}` || "0"),
        10n ** BigInt(fraction.length),
      );
    };

    const value = expression();
    if (position !== tokens.length) return { ok: false, code: "E-PARSE" };
    return { ok: true, value };
  } catch (error) {
    if (error instanceof CalcError) return { ok: false, code: error.code };
    throw error;
  }
}
