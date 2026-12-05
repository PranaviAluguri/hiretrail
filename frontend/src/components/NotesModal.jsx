import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';

export default function NotesModal({ application, onClose, onCountChange }) {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/notes/${application.id}`)
      .then(({ data }) => setNotes(data))
      .catch(() => toast.error('Could not load notes'))
      .finally(() => setLoading(false));
  }, [application.id]);

  const add = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      const { data } = await api.post(`/notes/${application.id}`, { content: text });
      const next = [data, ...notes];
      setNotes(next);
      setText('');
      onCountChange(application.id, next.length);
    } catch (err) {
      toast.error(errMsg(err, 'Could not add note'));
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/notes/${id}`);
      const next = notes.filter((n) => n.id !== id);
      setNotes(next);
      onCountChange(application.id, next.length);
    } catch (err) {
      toast.error(errMsg(err, 'Could not delete note'));
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h2>Notes · {application.company_name}</h2>
        <p className="muted">{application.role_title}</p>
        <form onSubmit={add} className="note-form">
          <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Interview prep, follow-ups, contacts..." />
          <button className="btn">Add note</button>
        </form>
        <div className="notes-list">
          {loading && <p className="muted">Loading...</p>}
          {!loading && notes.length === 0 && <p className="muted">No notes yet.</p>}
          {notes.map((n) => (
            <div key={n.id} className="note">
              <p>{n.content}</p>
              <div className="note-meta">
                <span>{new Date(n.created_at).toLocaleString()}</span>
                <button className="link-btn danger" onClick={() => remove(n.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
