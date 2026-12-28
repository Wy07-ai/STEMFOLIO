import React from "react";
import ReactDOM from "react-dom/client";
import "./style.css";

function App() {
  return (
    <main className="folio-page">
      <p className="eyebrow">Ruang belajar</p>
      <h1>Kertas Folio</h1>
      <p>Catatan belajar dan penyelesaian soal, tersusun rapi.</p>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
