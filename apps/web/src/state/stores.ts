import { create } from "zustand";
import { readJson, store, writeJson, PREFIX } from "../storage/kv.js";
import { mergeNotes, type UserData } from "../storage/portability.js";
import {
  DEFAULT_SETTINGS,
  historySchema,
  notesSchema,
  settingsSchema,
  type HistoryEntry,
  type SavedNote,
  type Settings,
} from "../storage/schema.js";

interface UiState {
  toast: string | null;
  calculatorOpen: boolean;
  helpOpen: boolean;
  say(message: string | null): void;
  setCalculator(open: boolean): void;
  setHelp(open: boolean): void;
}

export const useUi = create<UiState>((set) => ({
  toast: null,
  calculatorOpen: false,
  helpOpen: false,
  say: (toast) => set({ toast }),
  setCalculator: (calculatorOpen) => set({ calculatorOpen }),
  setHelp: (helpOpen) => set({ helpOpen }),
}));

function persist(key: string, value: unknown): void {
  if (!writeJson(key, value)) {
    useUi
      .getState()
      .say("Penyimpanan penuh atau diblokir. Ekspor atau hapus catatan lama.");
  }
}

interface DataState extends UserData {
  update(patch: Partial<Settings>): void;
  resetSettings(): void;
  saveNote(note: SavedNote): void;
  removeNote(id: string): void;
  addHistory(entry: HistoryEntry): void;
  clearHistory(): void;
  applyImport(data: UserData, mode: "gabung" | "timpa"): void;
  undoImport(): boolean;
  wipe(): void;
}

const snapshot = ({ settings, notes, history }: UserData): UserData => ({
  settings,
  notes,
  history,
});

export const useData = create<DataState>((set, get) => {
  const commit = (patch: Partial<UserData>) => {
    set(patch);
    if (patch.settings) persist("settings", patch.settings);
    if (patch.notes) persist("notes", patch.notes);
    if (patch.history) persist("calc", patch.history);
  };
  let backup: UserData | null = null;

  return {
    settings: readJson(
      "settings",
      (v) => settingsSchema.parse(v),
      DEFAULT_SETTINGS,
    ),
    notes: readJson("notes", (v) => notesSchema.parse(v), []),
    history: readJson("calc", (v) => historySchema.parse(v), []),
    update: (patch) => commit({ settings: { ...get().settings, ...patch } }),
    resetSettings: () => commit({ settings: DEFAULT_SETTINGS }),
    saveNote: (note) => commit({ notes: mergeNotes(get().notes, [note]) }),
    removeNote: (id) =>
      commit({ notes: get().notes.filter((note) => note.id !== id) }),
    addHistory: (entry) =>
      commit({ history: [entry, ...get().history].slice(0, 100) }),
    clearHistory: () => commit({ history: [] }),
    applyImport: (data, mode) => {
      backup = snapshot(get());
      persist("backup.preimport", backup);
      commit(
        mode === "timpa"
          ? data
          : {
              notes: mergeNotes(get().notes, data.notes),
              history: get().history.length > 0 ? get().history : data.history,
            },
      );
    },
    undoImport: () => {
      if (!backup) return false;
      commit(backup);
      backup = null;
      return true;
    },
    wipe: () => {
      for (const key of store.keys(PREFIX)) store.remove(key);
      set({ settings: DEFAULT_SETTINGS, notes: [], history: [] });
    },
  };
});
