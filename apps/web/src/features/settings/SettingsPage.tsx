import { useState, type ReactNode } from "react";
import { useData, useUi } from "../../state/stores.js";
import { isPersistent } from "../../storage/kv.js";
import {
  buildExport,
  readImport,
  type UserData,
} from "../../storage/portability.js";
import type { Settings } from "../../storage/schema.js";

/** Bingkai pratinjau online memblokir unduhan. */
const PRATINJAU = import.meta.env.MODE === "preview-file";

type Option = [value: string | number, label: string];

function Pilih<K extends keyof Settings>({
  name,
  label,
  options,
}: {
  name: K;
  label: string;
  options: Option[];
}) {
  const { settings, update } = useData();
  return (
    <label className="setting">
      {label}
      <select
        value={String(settings[name])}
        onChange={(e) => {
          const value = options.find(([v]) => String(v) === e.target.value)![0];
          update({ [name]: value } as Partial<Settings>);
        }}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function Centang({
  name,
  children,
}: {
  name: "margin" | "showTransitions" | "shortcutsEnabled";
  children: ReactNode;
}) {
  const { settings, update } = useData();
  return (
    <label className="setting">
      {children}
      <input
        type="checkbox"
        checked={settings[name]}
        onChange={(e) => update({ [name]: e.target.checked })}
      />
    </label>
  );
}

export function SettingsPage() {
  const { resetSettings, applyImport, undoImport, wipe } = useData();
  const say = useUi((s) => s.say);
  const [pending, setPending] = useState<{
    data: UserData;
    warning?: string;
  } | null>(null);
  const [imported, setImported] = useState(false);
  const [confirming, setConfirming] = useState<"reset" | "hapus" | null>(null);

  const exportData = async () => {
    const { settings, notes, history } = useData.getState();
    const now = new Date().toISOString();
    const text = await buildExport({ settings, notes, history }, now);
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `cadangan-${now.slice(0, 10)}.mipafolio.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024)
      return say("Berkas lebih besar dari 5 MB.");
    const result = await readImport(await file.text());
    if (!result.ok) return say(result.message);
    setPending(result);
  };

  const apply = (mode: "gabung" | "timpa") => {
    applyImport(pending!.data, mode);
    setPending(null);
    setImported(true);
    say("Data diimpor.");
  };

  return (
    <>
      <h1>Pengaturan</h1>
      {!isPersistent && (
        <p className="warning">
          ⚠ Penyimpanan diblokir: data hilang setelah tab ditutup.
        </p>
      )}

      <h2>Tampilan</h2>
      <Pilih
        name="theme"
        label="Tema"
        options={[
          ["auto", "Ikuti sistem"],
          ["krem", "Krem Folio"],
          ["putih", "Putih Bersih"],
          ["gelap", "Gelap"],
        ]}
      />
      <Pilih
        name="paper"
        label="Jenis kertas"
        options={[
          ["garis", "Bergaris"],
          ["petak", "Petak"],
          ["polos", "Polos"],
        ]}
      />
      <Centang name="margin">Garis margin merah</Centang>
      <Pilih
        name="ruleSpacing"
        label="Jarak baris"
        options={[
          ["rapat", "Rapat"],
          ["normal", "Normal"],
          ["renggang", "Renggang"],
        ]}
      />
      <Pilih
        name="noteFont"
        label="Huruf catatan"
        options={[
          ["tulisan-tangan", "Tulisan tangan"],
          ["serif", "Serif"],
          ["sans-terbaca", "Sans mudah dibaca"],
        ]}
      />
      <Pilih
        name="textScale"
        label="Ukuran huruf"
        options={[
          [85, "85%"],
          [100, "100%"],
          [115, "115%"],
          [130, "130%"],
          [140, "140%"],
        ]}
      />
      <Pilih
        name="writeSpeed"
        label="Animasi menulis"
        options={[
          ["cepat", "Cepat"],
          ["normal", "Normal"],
          ["lambat", "Lambat"],
          ["mati", "Mati"],
        ]}
      />

      <h2>Pengerjaan</h2>
      <Pilih
        name="detail"
        label="Tingkat detail"
        options={[
          ["ringkas", "Ringkas"],
          ["standar", "Standar"],
          ["lengkap", "Lengkap"],
        ]}
      />
      <Pilih
        name="altMethods"
        label="Cara lain"
        options={[
          ["tombol", "Pilih lewat tombol"],
          ["semua", "Tampilkan semua"],
          ["tersembunyi", "Sembunyikan"],
        ]}
      />
      <Pilih
        name="numberStyle"
        label="Gaya angka"
        options={[
          ["id", "1.234,5"],
          ["intl", "1,234.5"],
        ]}
      />
      <Pilih
        name="decimals"
        label="Angka di belakang koma"
        options={[0, 1, 2, 3, 4, 5, 6].map((n): Option => [n, String(n)])}
      />
      <Pilih
        name="stepNumbering"
        label="Penomoran langkah"
        options={[
          ["angka", "1, 2, 3"],
          ["huruf", "a, b, c"],
          ["tanpa", "Tanpa nomor"],
        ]}
      />
      <Centang name="showTransitions">Kalimat peralihan</Centang>
      <Centang name="shortcutsEnabled">Pintasan satu tombol</Centang>

      <h2>Data</h2>
      <p>Semua data tersimpan di perangkat ini saja.</p>
      <div className="actions">
        {!PRATINJAU && (
          <button onClick={() => void exportData()}>Ekspor</button>
        )}
        <label className="button">
          Impor
          <input
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {imported && (
          <button
            onClick={() => {
              if (undoImport()) say("Impor dibatalkan.");
              setImported(false);
            }}
          >
            Urungkan impor
          </button>
        )}
      </div>
      {pending && (
        <div className="panel" role="alertdialog" aria-label="Pratinjau impor">
          <p>
            Berkas berisi {pending.data.notes.length} catatan dan{" "}
            {pending.data.history.length} riwayat hitung.
          </p>
          {pending.warning && <p className="warning">⚠ {pending.warning}</p>}
          <div className="actions">
            <button onClick={() => apply("gabung")}>Gabungkan catatan</button>
            <button onClick={() => apply("timpa")}>Timpa semua</button>
            <button onClick={() => setPending(null)}>Batal</button>
          </div>
        </div>
      )}
      <div className="actions">
        <button onClick={() => setConfirming("reset")}>Reset pengaturan</button>
        <button onClick={() => setConfirming("hapus")}>
          Hapus seluruh data
        </button>
      </div>
      {confirming && (
        <div className="panel" role="alertdialog" aria-label="Konfirmasi">
          <p>
            {confirming === "reset"
              ? "Kembalikan semua pengaturan ke bawaan? Catatan tetap ada."
              : "Hapus semua catatan, riwayat, dan pengaturan? Tidak bisa dibatalkan."}
          </p>
          <div className="actions">
            <button
              onClick={() => {
                if (confirming === "reset") resetSettings();
                else wipe();
                setConfirming(null);
                say(
                  confirming === "reset"
                    ? "Pengaturan dikembalikan."
                    : "Semua data dihapus.",
                );
              }}
            >
              {confirming === "reset" ? "Ya, reset" : "Ya, hapus semua"}
            </button>
            <button autoFocus onClick={() => setConfirming(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
    </>
  );
}
