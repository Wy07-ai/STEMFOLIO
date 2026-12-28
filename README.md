# Kertas Folio

Monorepo pnpm untuk Kertas Folio. Workspace berisi `engine-types`, `engine`, `content`, `content-tools`, dan aplikasi `web` berbasis Vite, React 18, dan TypeScript. Semua proyek memakai konfigurasi TypeScript strict bersama dengan target ES2022.

## Persiapan

Gunakan Node.js 22 atau lebih baru dan pnpm 10. Dari direktori repo:

```sh
pnpm install
```

## Perintah

```sh
pnpm --filter @kertas-folio/web dev  # jalankan aplikasi web lokal
pnpm build                            # build seluruh workspace
pnpm test                             # jalankan seluruh tes Vitest
pnpm lint                             # lint seluruh repo dengan ESLint
pnpm typecheck                        # periksa tipe seluruh workspace
pnpm format                           # format file dengan Prettier
pnpm format:check                     # periksa format tanpa mengubah file
```

Atau jalankan perintah per paket dengan `pnpm --filter <nama-paket> <script>`, misalnya `pnpm --filter @kertas-folio/web dev`.
