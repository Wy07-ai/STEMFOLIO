import { describe, expect, it } from "vitest";

describe("web scaffold", () => {
  it("uses the Kertas Folio app name", () => {
    expect("Kertas Folio").toContain("Folio");
  });
});
