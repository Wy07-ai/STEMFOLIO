import { describe, expect, it } from "vitest";
import { memoryStore, readJson } from "../src/storage/kv.js";
import {
  buildExport,
  mergeNotes,
  readImport,
} from "../src/storage/portability.js";
import {
  DEFAULT_SETTINGS,
  settingsSchema,
  type SavedNote,
} from "../src/storage/schema.js";

const note = (id: string, updatedAt: number, title = id): SavedNote => ({
  id,
  scenarioId: "x",
  title,
  path: "/belajar/sd",
  inputs: {},
  createdAt: 0,
  updatedAt,
});
const data = { settings: DEFAULT_SETTINGS, notes: [note("a", 1)], history: [] };

describe("ekspor dan impor", () => {
  it("bolak-balik tanpa perubahan dan tanpa peringatan", async () => {
    await expect(
      readImport(await buildExport(data, "2027-01-01T00:00:00Z")),
    ).resolves.toEqual({
      ok: true,
      data,
    });
  });

  it("memperingatkan bila isi diubah setelah diekspor", async () => {
    const text = await buildExport(data, "2027-01-01T00:00:00Z");
    const result = await readImport(
      text.replace('"title": "a"', '"title": "b"'),
    );
    expect(result.ok && result.warning).toMatch(/Checksum/);
  });

  it("menolak berkas rusak, versi lebih baru, dan tautan di luar aplikasi", async () => {
    const text = await buildExport(data, "2027-01-01T00:00:00Z");
    for (const bad of [
      "{",
      text.replace('"formatVersion": 1', '"formatVersion": 2'),
      text.replace("/belajar/sd", "javascript:alert(1)"),
    ]) {
      expect((await readImport(bad)).ok).toBe(false);
    }
  });

  it("menggabungkan catatan menurut updatedAt", () => {
    const merged = mergeNotes(
      [note("a", 2, "baru")],
      [note("a", 1, "lama"), note("b", 3)],
    );
    expect(merged.map((n) => n.title)).toEqual(["b", "baru"]);
  });
});

describe("penyimpanan", () => {
  it("menyisihkan data rusak dan memakai nilai bawaan", () => {
    const kv = memoryStore();
    kv.set("mipafolio:v1:settings", "{rusak");
    const value = readJson(
      "settings",
      (v) => settingsSchema.parse(v),
      DEFAULT_SETTINGS,
      kv,
    );
    expect(value).toEqual(DEFAULT_SETTINGS);
    expect(kv.get("mipafolio:v1:settings.corrupt")).toBe("{rusak");
  });
});
