import {
  JENJANG,
  muatModul,
  NAMA_MAPEL,
  type Jenjang,
  type Kelas,
  type MapelId,
  type ModulMapel,
} from "@mipafolio/content";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SolverPage } from "../solver/SolverPage.js";

interface Lokasi {
  jenjang?: Jenjang;
  kelas?: Kelas;
  mapel?: MapelId;
}

function useLokasi(): Lokasi & {
  params: Readonly<Record<string, string | undefined>>;
} {
  const params = useParams();
  const jenjang = JENJANG.find((j) => j.id === params.jenjang);
  const kelas = jenjang?.kelas.find((k) => `kelas-${k}` === params.kelas);
  const mapel = jenjang?.mapel.find((m) => m === params.mapel);
  return {
    params,
    ...(jenjang ? { jenjang } : {}),
    ...(kelas ? { kelas } : {}),
    ...(mapel ? { mapel } : {}),
  };
}

export function Remah({ jenjang, kelas, mapel }: Lokasi) {
  return (
    <nav className="breadcrumbs" aria-label="Lokasi">
      <Link to="/">Beranda</Link>
      {jenjang && <Link to={`/belajar/${jenjang.id}`}>{jenjang.label}</Link>}
      {jenjang && kelas && (
        <Link to={`/belajar/${jenjang.id}/kelas-${kelas}`}>Kelas {kelas}</Link>
      )}
      {jenjang && kelas && mapel && (
        <Link to={`/belajar/${jenjang.id}/kelas-${kelas}/${mapel}`}>
          {NAMA_MAPEL[mapel]}
        </Link>
      )}
    </nav>
  );
}

function Pilihan({
  items,
}: {
  items: Array<{ to: string; label: string; note?: string }>;
}) {
  return (
    <ul className="cards">
      {items.map((item) => (
        <li key={item.to}>
          <Link to={item.to}>
            <strong>{item.label}</strong>
            {item.note && <span>{item.note}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Beranda() {
  return (
    <>
      <h1>MIPAFolio</h1>
      <p>
        Catatan langkah demi langkah, seperti ditulis tangan di kertas folio.
        Pilih jenjangmu.
      </p>
      <h2>Jenjang</h2>
      <Pilihan
        items={JENJANG.map((j) => ({
          to: `/belajar/${j.id}`,
          label: j.label,
          note: `Kelas ${j.kelas[0]}–${j.kelas.at(-1)}`,
        }))}
      />
      <h2>Alat bantu</h2>
      <Pilihan
        items={[
          { to: "/alat/kalkulator", label: "Kalkulator" },
          { to: "/alat/konverter", label: "Konverter satuan" },
        ]}
      />
    </>
  );
}

export function TidakAda() {
  return (
    <>
      <h1>Halaman tidak ditemukan</h1>
      <p>
        <Link to="/">Kembali ke Beranda</Link>
      </p>
    </>
  );
}

export function PilihKelas() {
  const { jenjang } = useLokasi();
  if (!jenjang) return <TidakAda />;
  return (
    <>
      <Remah jenjang={jenjang} />
      <h1>{jenjang.label}: pilih kelas</h1>
      <Pilihan
        items={jenjang.kelas.map((k) => ({
          to: `/belajar/${jenjang.id}/kelas-${k}`,
          label: `Kelas ${k}`,
        }))}
      />
    </>
  );
}

export function PilihMapel() {
  const { jenjang, kelas } = useLokasi();
  if (!jenjang || !kelas) return <TidakAda />;
  return (
    <>
      <Remah jenjang={jenjang} kelas={kelas} />
      <h1>Kelas {kelas}: pilih mata pelajaran</h1>
      <Pilihan
        items={jenjang.mapel.map((m) => ({
          to: `/belajar/${jenjang.id}/kelas-${kelas}/${m}`,
          label: NAMA_MAPEL[m],
        }))}
      />
    </>
  );
}

/** Halaman daftar topik dan halaman skenario berbagi pemuatan chunk yang sama. */
export function Mapel() {
  const { jenjang, kelas, mapel, params } = useLokasi();
  const key = `${jenjang?.id}/${kelas}/${mapel}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    modul: ModulMapel | null;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!jenjang || !kelas || !mapel) return;
    let alive = true;
    muatModul(jenjang.id, kelas, mapel).then(
      (modul) => alive && setLoaded({ key, modul }),
      () => alive && setLoaded({ key, modul: null }),
    );
    return () => {
      alive = false;
    };
  }, [key, attempt]);

  if (!jenjang || !kelas || !mapel) return <TidakAda />;
  if (loaded?.key !== key) return <p role="status">Membuka materi…</p>;
  if (!loaded.modul) {
    return (
      <p role="alert">
        Materi gagal dimuat.{" "}
        <button
          onClick={() => {
            setLoaded(null);
            setAttempt(attempt + 1);
          }}
        >
          Coba lagi
        </button>
      </p>
    );
  }
  const { topik } = loaded.modul;
  const base = `/belajar/${jenjang.id}/kelas-${kelas}/${mapel}`;

  if (params.skenario) {
    const found = topik
      .flatMap((t) => t.skenario)
      .find((s) => s.slug === params.skenario);
    if (!found) return <TidakAda />;
    return (
      <>
        <Remah jenjang={jenjang} kelas={kelas} mapel={mapel} />
        <SolverPage key={found.def.id} def={found.def} />
      </>
    );
  }

  return (
    <>
      <Remah jenjang={jenjang} kelas={kelas} mapel={mapel} />
      <h1>
        {NAMA_MAPEL[mapel]} Kelas {kelas}
      </h1>
      {topik.length === 0 && (
        <p>Belum ada materi untuk kelas ini. Akan diisi bertahap.</p>
      )}
      {topik.map((t) => (
        <section key={t.slug}>
          <h2>{t.judul}</h2>
          <Pilihan
            items={t.skenario.map((s) => ({
              to: `${base}/${s.slug}`,
              label: s.def.title,
            }))}
          />
        </section>
      ))}
    </>
  );
}
