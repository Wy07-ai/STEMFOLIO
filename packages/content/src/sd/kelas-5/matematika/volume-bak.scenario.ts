import type { InputSpec, ScenarioDef } from "@mipafolio/engine-types";
import { tex } from "../../../shared/tex.js";

const panjang = (key: string, label: string, awal: string): InputSpec => ({
  key,
  label,
  symbolTex: key,
  kind: "number",
  unit: { allowed: ["cm", "dm", "m"], default: "cm" },
  range: { min: "0", minExclusive: true },
  default: awal,
});

/** Skenario contoh untuk menguji tampilan. Belum ditinjau, jadi berstatus draft. */
export const volumeBakSebagian: ScenarioDef = {
  id: "mtk.sd56.volume-bak.sebagian-terisi",
  topicId: "mtk.sd56.volume-bak",
  title: "Volume bak mandi terisi sebagian",
  story:
    "Sebuah bak mandi berbentuk balok diisi air hanya sebagian. Berapa liter air di dalamnya?",
  status: "draft",
  version: 1,
  track: "dasar",
  updatedAt: "2027-01-01",
  tags: ["volume", "balok", "pecahan", "konversi"],
  engine: { kind: "graph" },
  inputs: [
    panjang("p", "Panjang bak", "80"),
    panjang("l", "Lebar bak", "60"),
    panjang("t", "Tinggi bak", "50"),
    {
      key: "f",
      label: "Bagian yang terisi",
      kind: "fraction",
      range: { min: "0", max: "1" },
      default: "3/4",
      helper: "Boleh pecahan (3/4), desimal (0,75), atau persen (75%).",
    },
  ],
  derived: [
    {
      key: "Vpenuh",
      label: "Volume penuh",
      unit: "cm3",
      tex: tex`V = p \times l \times t`,
      expr: {
        kind: "mul",
        args: [
          { kind: "ref", key: "p" },
          { kind: "ref", key: "l" },
          { kind: "ref", key: "t" },
        ],
      },
    },
  ],
  methods: [
    {
      id: "cara-1",
      title: "Cara 1: hitung volume penuh, lalu ambil bagiannya",
      steps: [
        {
          id: "s1",
          kind: "formula",
          say: "Pertama, kita cari volume bak jika penuh.",
        },
      ],
    },
    {
      id: "cara-2",
      title: "Cara 2: cari tinggi air dahulu",
      steps: [
        {
          id: "s1",
          kind: "compute",
          say: "Air hanya setinggi sebagian tinggi bak.",
        },
      ],
    },
  ],
  answer: {
    key: "liter",
    label: "Air di dalam bak",
    unit: "L",
    display: { mode: "mixed" },
    sentenceTemplate: "Jadi, air di dalam bak adalah {value} liter.",
  },
  validation: [],
  examples: [
    {
      id: "ex1",
      inputs: { p: "80", l: "60", t: "50", f: "3/4" },
      expect: { liter: "180" },
    },
  ],
};
