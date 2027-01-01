# MIPAFolio

Aplikasi web edukasi STEM/MIPA 100% deterministik (tanpa AI saat runtime), statis dan bisa dipakai offline (PWA), dengan tampilan catatan tulisan tangan di atas kertas folio bergaris.

## Persiapan

Node.js 22+ dan pnpm 10.

```sh
pnpm install
pnpm --filter @mipafolio/web dev   # buka alamat yang ditampilkan Vite
```

## Perintah

```sh
pnpm build        # periksa tipe semua paket + build apps/web ke apps/web/dist
pnpm test
pnpm lint
pnpm typecheck
pnpm format
pnpm --filter @mipafolio/web preview             # coba hasil build (termasuk PWA/offline)
pnpm --filter @mipafolio/web build:preview-file  # satu berkas HTML di apps/web/dist-preview
```

## Struktur

```text
apps/web/src/
  features/{nav,solver,tools,settings,notes}
  storage/ state/ shortcuts/ theme/ ui/
packages/
  engine-types/   tipe bersama (tanpa runtime)
  engine/         numerik eksak, kalkulator, konversi satuan, solver demo
  content/src/    {sd,smp,sma}/kelas-N/<mapel>/ dan shared/
  content-tools/  tes aturan arsitektur
```

## Arah pengerjaan

UI dan fondasi lebih dulu; materi diisi bertahap per jenjang → kelas → mata pelajaran, memakai rujukan PDF SIBI kelas yang bersangkutan.

### Menambah materi

1. Buat `packages/content/src/<jenjang>/kelas-N/<mapel>/<nama>.scenario.ts` (`ScenarioDef`).
2. Daftarkan di `index.ts` folder itu (`modul.topik`).
3. Untuk folder baru, tambahkan juga satu baris di `PEMUAT` pada `packages/content/src/index.ts`.

Catatan: saat ini hanya skenario bak mandi yang bisa dihitung, lewat solver sementara `packages/engine/src/demo/`. Skenario baru butuh pipeline `solve()` (P-008 sampai P-015) lebih dulu.
