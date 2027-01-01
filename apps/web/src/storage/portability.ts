import {
  exportSchema,
  type ExportFile,
  type HistoryEntry,
  type SavedNote,
  type Settings,
} from "./schema.js";

export interface UserData {
  settings: Settings;
  notes: SavedNote[];
  history: HistoryEntry[];
}

const MAX_BYTES = 5 * 1024 * 1024;

async function checksum(data: unknown): Promise<string | undefined> {
  if (!globalThis.crypto?.subtle) return undefined;
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${[...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export async function buildExport(
  data: UserData,
  exportedAt: string,
): Promise<string> {
  const sum = await checksum(data);
  const file: ExportFile = {
    format: "mipafolio-export",
    formatVersion: 1,
    exportedAt,
    data,
    ...(sum ? { checksum: sum } : {}),
  };
  return JSON.stringify(file, null, 2);
}

export type ImportResult =
  | { ok: true; data: UserData; warning?: string }
  | { ok: false; message: string };

export async function readImport(text: string): Promise<ImportResult> {
  if (text.length > MAX_BYTES)
    return { ok: false, message: "Berkas lebih besar dari 5 MB." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: "Berkas bukan JSON yang valid." };
  }
  const parsed = exportSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Isi berkas tidak sesuai format ekspor MIPAFolio versi 1.",
    };
  }
  const original = (raw as { data: unknown }).data;
  const expected = parsed.data.checksum;
  const actual = expected ? await checksum(original) : undefined;
  return {
    ok: true,
    data: parsed.data.data,
    ...(expected && actual && expected !== actual
      ? { warning: "Checksum tidak cocok. Berkas mungkin pernah diubah." }
      : {}),
  };
}

/** Catatan digabung per id; yang `updatedAt`-nya lebih baru menang. */
export function mergeNotes(
  current: SavedNote[],
  incoming: SavedNote[],
): SavedNote[] {
  const byId = new Map(current.map((note) => [note.id, note]));
  for (const note of incoming) {
    const existing = byId.get(note.id);
    if (!existing || note.updatedAt > existing.updatedAt)
      byId.set(note.id, note);
  }
  return [...byId.values()]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 300);
}
