import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseList, parseNumber } from "../../src/numeric/parse.js";

describe("parseNumber", () => {
  it.each([
    ["2,5", "id", 5n, 2n],
    ["2.5", "id", 5n, 2n],
    ["2,5", "intl", 5n, 2n],
    ["2.5", "intl", 5n, 2n],
    ["1.250.000", "id", 1_250_000n, 1n],
    ["3/4", "id", 3n, 4n],
    ["1 1/2", "id", 3n, 2n],
    ["12,5%", "id", 1n, 8n],
    ["1,8e-5", "id", 9n, 500_000n],
    ["1,8x10^-5", "id", 9n, 500_000n],
    ["1,8*10^-5", "id", 9n, 500_000n],
    ["-3", "id", -3n, 1n],
    ["−3", "id", -3n, 1n],
    ["١٢,٥", "id", 25n, 2n],
  ])("parses %s using %s style", (text, style, numerator, denominator) => {
    const result = parseNumber(text, style as "id" | "intl");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({ n: numerator, d: denominator });
      expect(result.readout).toContain("Terbaca:");
    }
  });

  it("uses the configured style for ambiguous one-separator thousands", () => {
    const id = parseNumber("1.234", "id");
    expect(id).toMatchObject({
      ok: true,
      value: { n: 1234n, d: 1n },
      readout: "Terbaca: 1.234 (seribu dua ratus tiga puluh empat)",
      notice: {
        code: "I-NUMBER-AMBIGUOUS",
        severity: "info",
        fixes: [{ label: "Maksudnya 1,234", patch: { value: "1,234" } }],
      },
    });

    expect(parseNumber("1.234", "intl")).toMatchObject({
      ok: true,
      value: { n: 617n, d: 500n },
    });
  });

  it("returns typed parse and length issues for invalid input", () => {
    expect(parseNumber("bukan angka", "id")).toMatchObject({
      ok: false,
      issue: { code: "E-PARSE", severity: "error", layer: "L1" },
    });
    expect(parseNumber("1".repeat(61), "id")).toMatchObject({
      ok: false,
      issue: { code: "E-TOO-LONG" },
    });
    expect(parseNumber("3/0", "id")).toMatchObject({
      ok: false,
      issue: { code: "E-PARSE" },
    });
  });

  it("does not throw for arbitrary user strings", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (text) => {
        expect(() => parseNumber(text, "id")).not.toThrow();
      }),
      { numRuns: 1_000 },
    );
  });
});

describe("parseList", () => {
  it("splits semicolons, newlines, whitespace, and non-decimal commas", () => {
    expect(parseList("3/4; 1 1/2\n70 80 75")).toEqual({
      ok: true,
      value: ["3/4", "1 1/2", "70", "80", "75"],
    });
    expect(parseList("1/2,3/4")).toEqual({
      ok: true,
      value: ["1/2", "3/4"],
    });
    expect(parseList("1,2")).toEqual({
      ok: true,
      value: ["1,2"],
    });
  });

  it("normalizes list digits and enforces item and digit limits", () => {
    expect(parseList("١٠; ٢٠")).toEqual({ ok: true, value: ["10", "20"] });
    expect(parseList(Array.from({ length: 501 }, () => "1").join(";"))).toMatchObject({
      ok: false,
      issue: { code: "E-TOO-LONG" },
    });
    expect(parseList(`${"1".repeat(61)};2`)).toMatchObject({
      ok: false,
      issue: { code: "E-TOO-LONG" },
    });
  });

  it("does not throw for arbitrary user strings", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (text) => {
        expect(() => parseList(text)).not.toThrow();
      }),
      { numRuns: 1_000 },
    );
  });
});
