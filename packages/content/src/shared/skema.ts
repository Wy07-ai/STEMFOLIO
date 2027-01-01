import { z } from "zod";

const teks = z.string().min(1);

export const skemaInput = z
  .object({
    key: teks,
    label: teks,
    kind: z.enum([
      "number",
      "integer",
      "fraction",
      "percent",
      "choice",
      "list",
    ]),
    default: z.string(),
    symbolTex: teks.optional(),
    helper: teks.optional(),
    optional: z.boolean().optional(),
    unit: z
      .object({ allowed: z.array(teks).min(1), default: teks })
      .refine(
        (u) => u.allowed.includes(u.default),
        "satuan bawaan tidak ada di daftar",
      )
      .optional(),
    range: z
      .object({
        min: teks.optional(),
        max: teks.optional(),
        minExclusive: z.boolean().optional(),
        maxExclusive: z.boolean().optional(),
      })
      .optional(),
    choices: z.array(z.object({ value: teks, label: teks })).optional(),
  })
  .strict();

/** Pemeriksaan struktur minimum. Skema lengkap menyusul di P-016. */
export const skemaSkenario = z.object({
  id: z.string().regex(/^[a-z0-9]+(\.[a-z0-9-]+)+$/),
  title: teks,
  story: teks,
  status: z.enum(["draft", "review", "published", "deprecated"]),
  version: z.number().int().positive(),
  inputs: z.array(skemaInput).min(1),
  methods: z
    .array(
      z.object({ id: teks, title: teks, steps: z.array(z.unknown()).min(1) }),
    )
    .min(1),
});
