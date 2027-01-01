import { Component, useEffect, type ReactNode } from "react";
import {
  HashRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Beranda,
  Mapel,
  PilihKelas,
  PilihMapel,
  TidakAda,
} from "./features/nav/Navigasi.js";
import { NotesPage } from "./features/notes/NotesPage.js";
import { SettingsPage } from "./features/settings/SettingsPage.js";
import { Calculator } from "./features/tools/Calculator.js";
import { Converter } from "./features/tools/Converter.js";
import {
  createKeyHandler,
  listShortcuts,
  register,
} from "./shortcuts/manager.js";
import { useData, useUi } from "./state/stores.js";
import type { Settings } from "./storage/schema.js";
import { useTheme } from "./theme/useTheme.js";

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">
        Maaf, ada yang tidak beres di halaman ini.{" "}
        <a href="#/" onClick={() => location.reload()}>
          Muat ulang
        </a>
      </p>
    ) : (
      this.props.children
    );
  }
}

const THEMES: Settings["theme"][] = ["krem", "putih", "gelap"];

function Shortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const ui = () => useUi.getState();
    const go = (path: string) => () => void navigate(path);
    const unregister = register(
      {
        id: "app.help",
        group: "Global",
        keys: ["?"],
        description: "Daftar pintasan",
        run: () => ui().setHelp(!ui().helpOpen),
      },
      {
        id: "app.calc",
        group: "Global",
        keys: ["k"],
        description: "Buka/tutup kalkulator",
        run: () => ui().setCalculator(!ui().calculatorOpen),
      },
      {
        id: "app.theme",
        group: "Global",
        keys: ["t"],
        description: "Ganti tema",
        run: () => {
          const { settings, update } = useData.getState();
          update({
            theme:
              THEMES[(THEMES.indexOf(settings.theme) + 1) % THEMES.length]!,
          });
        },
      },
      {
        id: "app.home",
        group: "Global",
        keys: ["g", "h"],
        description: "Ke Beranda",
        run: go("/"),
      },
      {
        id: "app.settings",
        group: "Global",
        keys: ["g", "s"],
        description: "Ke Pengaturan",
        run: go("/pengaturan"),
      },
      {
        id: "app.notes",
        group: "Global",
        keys: ["g", "c"],
        description: "Ke Catatan",
        run: go("/catatan"),
      },
      {
        id: "app.escape",
        group: "Global",
        keys: ["Escape"],
        description: "Tutup lapisan teratas",
        run: () => {
          if (ui().helpOpen) ui().setHelp(false);
          else if (ui().calculatorOpen) ui().setCalculator(false);
          else if (ui().toast) ui().say(null);
          else return false;
        },
      },
    );
    const handler = createKeyHandler({
      enabled: () => useData.getState().settings.shortcutsEnabled,
      now: () => performance.now(),
    });
    document.addEventListener("keydown", handler);
    return () => {
      unregister();
      document.removeEventListener("keydown", handler);
    };
  }, [navigate]);
  return null;
}

function Layout() {
  const { calculatorOpen, setCalculator, helpOpen, setHelp, toast, say } =
    useUi();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => say(null), 3500);
    return () => clearTimeout(timer);
  }, [toast, say]);

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          MIPAFolio
        </Link>
        <nav aria-label="Utama">
          <NavLink to="/catatan">Catatan</NavLink>
          <NavLink to="/pengaturan">Pengaturan</NavLink>
          <button onClick={() => setHelp(true)} aria-label="Daftar pintasan">
            ?
          </button>
        </nav>
      </header>

      <main className="sheet">
        <Boundary key={pathname}>
          <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/belajar/:jenjang" element={<PilihKelas />} />
            <Route path="/belajar/:jenjang/:kelas" element={<PilihMapel />} />
            <Route path="/belajar/:jenjang/:kelas/:mapel" element={<Mapel />} />
            <Route
              path="/belajar/:jenjang/:kelas/:mapel/:skenario"
              element={<Mapel />}
            />
            <Route
              path="/alat/kalkulator"
              element={
                <>
                  <h1>Kalkulator</h1>
                  <Calculator />
                </>
              }
            />
            <Route
              path="/alat/konverter"
              element={
                <>
                  <h1>Konverter satuan</h1>
                  <Converter />
                </>
              }
            />
            <Route path="/catatan" element={<NotesPage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
            <Route path="*" element={<TidakAda />} />
          </Routes>
        </Boundary>
      </main>

      {!pathname.startsWith("/alat/") && (
        <>
          {calculatorOpen && <ToolPanel onClose={() => setCalculator(false)} />}
          {!calculatorOpen && (
            <button className="fab primary" onClick={() => setCalculator(true)}>
              Kalkulator
            </button>
          )}
        </>
      )}

      {helpOpen && (
        <div className="overlay" onClick={() => setHelp(false)}>
          <div
            className="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Pintasan keyboard"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Pintasan keyboard</h2>
            <dl>
              {listShortcuts().map((s) => (
                <div key={s.id}>
                  <dt>
                    {s.mod && <kbd>Ctrl/⌘</kbd>}{" "}
                    {s.keys.map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}
                  </dt>
                  <dd>{s.description}</dd>
                </div>
              ))}
            </dl>
            <button autoFocus onClick={() => setHelp(false)}>
              Tutup
            </button>
          </div>
        </div>
      )}
      <div className="toast-region" role="status">
        {toast && <p className="toast">{toast}</p>}
      </div>
    </>
  );
}

function ToolPanel({ onClose }: { onClose(): void }) {
  return (
    <aside className="tool-panel" aria-label="Alat bantu">
      <header>
        <strong>Alat bantu</strong>
        <button onClick={onClose} aria-label="Tutup alat bantu">
          ✕
        </button>
      </header>
      <Calculator />
      <details>
        <summary>Konverter satuan</summary>
        <Converter />
      </details>
    </aside>
  );
}

export function App() {
  useTheme();
  return (
    <HashRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Shortcuts />
      <Layout />
    </HashRouter>
  );
}
