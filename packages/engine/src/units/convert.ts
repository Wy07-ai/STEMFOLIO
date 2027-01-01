import type { Rat } from "@mipafolio/engine-types";
import { add, div, mul, rat, sub } from "../numeric/rational.js";

export interface UnitDef {
  id: string;
  label: string;
  /** Faktor eksak ke satuan dasar kategori. */
  factor: Rat;
  /** Hanya suhu: kelvin = (nilai + offset) × faktor. */
  offset?: Rat;
}

export interface UnitCategory {
  id: string;
  label: string;
  units: UnitDef[];
}

const u = (id: string, label: string, n: bigint, d = 1n): UnitDef => ({
  id,
  label,
  factor: rat(n, d),
});

export const UNIT_CATEGORIES: readonly UnitCategory[] = [
  {
    id: "panjang",
    label: "Panjang",
    units: [
      u("mm", "mm", 1n, 1000n),
      u("cm", "cm", 1n, 100n),
      u("dm", "dm", 1n, 10n),
      u("m", "m", 1n),
      u("dam", "dam", 10n),
      u("hm", "hm", 100n),
      u("km", "km", 1000n),
      u("inci", "inci", 254n, 10000n),
    ],
  },
  {
    id: "luas",
    label: "Luas",
    units: [
      u("cm2", "cm²", 1n, 10000n),
      u("m2", "m²", 1n),
      u("are", "are", 100n),
      u("ha", "hektare", 10000n),
      u("km2", "km²", 1000000n),
    ],
  },
  {
    id: "volume",
    label: "Volume",
    units: [
      u("mL", "mL", 1n, 1000n),
      u("cm3", "cm³", 1n, 1000n),
      u("L", "liter", 1n),
      u("dm3", "dm³", 1n),
      u("m3", "m³", 1000n),
    ],
  },
  {
    id: "massa",
    label: "Massa",
    units: [
      u("mg", "mg", 1n, 1000000n),
      u("g", "g", 1n, 1000n),
      u("ons", "ons (100 g)", 1n, 10n),
      u("kg", "kg", 1n),
      u("kuintal", "kuintal", 100n),
      u("ton", "ton", 1000n),
    ],
  },
  {
    id: "waktu",
    label: "Waktu",
    units: [
      u("detik", "detik", 1n),
      u("menit", "menit", 60n),
      u("jam", "jam", 3600n),
      u("hari", "hari", 86400n),
      u("minggu", "minggu", 604800n),
    ],
  },
  {
    id: "kecepatan",
    label: "Kecepatan",
    units: [u("ms", "m/s", 1n), u("kmh", "km/jam", 5n, 18n)],
  },
  {
    id: "suhu",
    label: "Suhu",
    units: [
      { ...u("C", "°C", 1n), offset: rat(27315n, 100n) },
      u("K", "K", 1n),
      { ...u("F", "°F", 5n, 9n), offset: rat(45967n, 100n) },
    ],
  },
];

export function findUnit(
  categoryId: string,
  unitId: string,
): UnitDef | undefined {
  return UNIT_CATEGORIES.find((c) => c.id === categoryId)?.units.find(
    (x) => x.id === unitId,
  );
}

export function convert(value: Rat, from: UnitDef, to: UnitDef): Rat {
  const zero = rat(0n);
  const base = mul(add(value, from.offset ?? zero), from.factor);
  const result = div(base, to.factor);
  if (!result.ok) throw new RangeError("Unit factor must not be zero.");
  return sub(result.value, to.offset ?? zero);
}
