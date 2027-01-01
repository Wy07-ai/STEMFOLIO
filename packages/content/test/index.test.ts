import { describe, expect, it } from "vitest";
import { JENJANG, PEMUAT, muatModul, skemaSkenario } from "../src/index.js";

describe("katalog konten", () => {
  it("memetakan jenjang ke kelas 1 sampai 12 tanpa celah", () => {
    expect(JENJANG.flatMap((j) => [...j.kelas])).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });

  it("semua skenario lolos skema dan ID-nya unik", async () => {
    const modul = await Promise.all(
      Object.values(PEMUAT).map((muat) => muat()),
    );
    const defs = modul.flatMap((m) =>
      m.modul.topik.flatMap((t) => t.skenario.map((s) => s.def)),
    );
    for (const def of defs)
      expect(() => skemaSkenario.parse(def)).not.toThrow();
    expect(new Set(defs.map((d) => d.id)).size).toBe(defs.length);
  });

  it("kelas tanpa materi menghasilkan daftar kosong", async () => {
    await expect(muatModul("sd", 1, "matematika")).resolves.toEqual({
      topik: [],
    });
  });
});
