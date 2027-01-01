import type { ScenarioDef } from "@mipafolio/engine-types";

export type JenjangId = "sd" | "smp" | "sma";
export type Kelas = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type MapelId = "matematika" | "ipa" | "fisika" | "kimia" | "biologi";

export interface Topik {
  slug: string;
  judul: string;
  skenario: Array<{ slug: string; def: ScenarioDef }>;
}

/** Bentuk yang diekspor setiap folder `jenjang/kelas-N/mapel`. */
export interface ModulMapel {
  topik: Topik[];
}

export interface Jenjang {
  id: JenjangId;
  label: string;
  kelas: readonly Kelas[];
  mapel: readonly MapelId[];
}

export const JENJANG: readonly Jenjang[] = [
  { id: "sd", label: "SD", kelas: [1, 2, 3, 4, 5, 6], mapel: ["matematika"] },
  { id: "smp", label: "SMP", kelas: [7, 8, 9], mapel: ["matematika", "ipa"] },
  {
    id: "sma",
    label: "SMA/SMK",
    kelas: [10, 11, 12],
    mapel: ["matematika", "fisika", "kimia", "biologi"],
  },
];

export const NAMA_MAPEL: Record<MapelId, string> = {
  matematika: "Matematika",
  ipa: "IPA",
  fisika: "Fisika",
  kimia: "Kimia",
  biologi: "Biologi",
};
