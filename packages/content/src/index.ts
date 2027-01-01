import type {
  JenjangId,
  Kelas,
  MapelId,
  ModulMapel,
} from "./shared/katalog.js";

export * from "./shared/katalog.js";
export * from "./shared/skema.js";
export * from "./shared/tex.js";

type Pemuat = () => Promise<{ modul: ModulMapel }>;

/** Satu entri per folder, sehingga tiap kelas-mapel menjadi chunk terpisah. */
export const PEMUAT: Record<string, Pemuat> = {
  "sd/4/matematika": () => import("./sd/kelas-4/matematika/index.js"),
  "sd/5/matematika": () => import("./sd/kelas-5/matematika/index.js"),
  "sd/6/matematika": () => import("./sd/kelas-6/matematika/index.js"),
  "smp/7/matematika": () => import("./smp/kelas-7/matematika/index.js"),
  "smp/7/ipa": () => import("./smp/kelas-7/ipa/index.js"),
  "sma/10/matematika": () => import("./sma/kelas-10/matematika/index.js"),
  "sma/10/fisika": () => import("./sma/kelas-10/fisika/index.js"),
  "sma/10/kimia": () => import("./sma/kelas-10/kimia/index.js"),
  "sma/10/biologi": () => import("./sma/kelas-10/biologi/index.js"),
};

export async function muatModul(
  jenjang: JenjangId,
  kelas: Kelas,
  mapel: MapelId,
): Promise<ModulMapel> {
  const pemuat = PEMUAT[`${jenjang}/${kelas}/${mapel}`];
  return pemuat ? (await pemuat()).modul : { topik: [] };
}
