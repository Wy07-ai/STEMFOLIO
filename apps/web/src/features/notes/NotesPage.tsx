import { Link } from "react-router-dom";
import { useData } from "../../state/stores.js";

export function NotesPage() {
  const { notes, removeNote } = useData();
  return (
    <>
      <h1>Catatan tersimpan</h1>
      {notes.length === 0 && (
        <p>
          Belum ada catatan. Hitung sebuah skenario, lalu tekan “Simpan
          catatan”.
        </p>
      )}
      <ul className="list">
        {notes.map((note) => (
          <li key={note.id}>
            <Link to={`${note.path}?catatan=${encodeURIComponent(note.id)}`}>
              {note.title}
            </Link>
            <span className="hint">
              {new Date(note.updatedAt).toLocaleString("id-ID")}
            </span>
            <button onClick={() => removeNote(note.id)}>Hapus</button>
          </li>
        ))}
      </ul>
    </>
  );
}
