import { z } from "zod";

const pilihan = <U extends string, T extends [U, ...U[]]>(
  values: T,
  fallback: T[number],
) => z.enum(values).catch(fallback);

const bentuk = {
  theme: pilihan(["auto", "krem", "putih", "gelap"], "auto"),
  paper: pilihan(["garis", "petak", "polos"], "garis"),
  margin: z.boolean().catch(true),
  ruleSpacing: pilihan(["rapat", "normal", "renggang"], "normal"),
  noteFont: pilihan(
    ["tulisan-tangan", "serif", "sans-terbaca"],
    "tulisan-tangan",
  ),
  textScale: z.number().min(85).max(140).catch(100),
  writeSpeed: pilihan(["cepat", "normal", "lambat", "mati"], "normal"),
  numberStyle: pilihan(["id", "intl"], "id"),
  decimals: z.number().int().min(0).max(6).catch(2),
  detail: pilihan(["ringkas", "standar", "lengkap"], "standar"),
  altMethods: pilihan(["semua", "tombol", "tersembunyi"], "tombol"),
  showTransitions: z.boolean().catch(true),
  stepNumbering: pilihan(["angka", "huruf", "tanpa"], "angka"),
  shortcutsEnabled: z.boolean().catch(true),
};

export const settingsSchema = z.object(bentuk);
export type Settings = z.infer<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

export const noteSchema = z
  .object({
    id: z.string().max(100),
    scenarioId: z.string().max(200),
    title: z.string().max(200),
    path: z.string().max(300).startsWith("/belajar/"),
    inputs: z.record(z.string().max(200)),
    createdAt: z.number(),
    updatedAt: z.number(),
  })
  .strict();
export type SavedNote = z.infer<typeof noteSchema>;
export const notesSchema = z.array(noteSchema).max(300);

export const historySchema = z
  .array(
    z
      .object({ expr: z.string().max(200), result: z.string().max(12000) })
      .strict(),
  )
  .max(100);
export type HistoryEntry = z.infer<typeof historySchema>[number];

export const exportSchema = z
  .object({
    format: z.literal("mipafolio-export"),
    formatVersion: z.literal(1),
    exportedAt: z.string(),
    data: z
      .object({
        settings: settingsSchema,
        notes: notesSchema,
        history: historySchema,
      })
      .strict(),
    checksum: z.string().optional(),
  })
  .strict();
export type ExportFile = z.infer<typeof exportSchema>;
