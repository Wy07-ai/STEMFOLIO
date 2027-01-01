import type { ModulMapel } from "../../../shared/katalog.js";
import { volumeBakSebagian } from "./volume-bak.scenario.js";

export const modul: ModulMapel = {
  topik: [
    {
      slug: "volume-bangun-ruang",
      judul: "Volume bangun ruang",
      skenario: [{ slug: "bak-mandi-terisi-sebagian", def: volumeBakSebagian }],
    },
  ],
};
