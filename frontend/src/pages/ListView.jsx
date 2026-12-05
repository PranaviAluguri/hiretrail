import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../api/client';
import useApplications from '../hooks/useApplications';
import ApplicationModal from '../components/ApplicationModal';
import NotesModal from '../components/NotesModal';
import { STATUSES, fmtDate } from '../utils/constants';

export default function ListView() {
  const { apps, setApps, loading, reload } = useApplications();
  const [timeline, setTimeline] = useState([]);
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null); // {} = new, {app} = edit
  const [notesFor, setNotesFor] = useState(null);

  const loadTimeline = () => api.get('/stats/timeline').then(({ data }) => setTimeline(data)).catch(() => {});
  useEffect(() => {
    loadTimeline();
  }, []);

  const counts = useMemo(() => {
    const c = { all: apps.length };
    STATUSES.forEach((s) => (c[s.key] = apps.filter((a) => a.current_status === s.key).length));
    return c;
  }, [apps]);

  const visible = apps.filter((a) => {
    const q = query.trim().toLowerCase();
    return (
      (tab === 'all' || a.current_status === tab) &&
      (!q || a.role_title.toLowerCase().includes(q) || a.company_name.toLowerCase().includes(q))
    );
  });

  const changeStatus = async (app, status) => {
    const prev = apps;
    setApps(apps.map((a) => (a.id === app.id ? { ...a, current_status: status } : a)));
    try {
      await api.put(`/applications/${app.id}/status`, { status });
    } catch (err) {
      setApps(prev);
      toast.error(errMsg(err, 'Could not update status'));
    }
  };

  const remove = async (app) => {
    if (!window.confirm(`Delete ${app.role_title} at ${app.company_name}?`)) return;
    try {
      await api.delete(`/applications/${app.id}`);
      setApps(apps.filter((a) => a.id !== app.id));
      loadTimeline();
      toast.success('Application deleted');
    } catch (err) {
      toast.error(errMsg(err, 'Could not delete'));
    }
  };

  const updateNotesCount = (id, n) => setApps((list) => list.map((a) => (a.id === id ? { ...a, notes_count: n } : a)));

  return (
    <>
      <div className="page-head">
        <h1>My Applications</h1>
        <button className="btn" onClick={() => setModal({})}>+ Add Application</button>
      </div>

      <div className="stats">
        {STATUSES.map((s) => (
          <div key={s.key} className="stat" style={{ borderTopColor: s.color }}>
            <span className="stat-num">{counts[s.key]}</span>
            <span className="muted">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Applications over time</h3>
        {timeline.length === 0 ? (
          <p className="muted">Add applications to see your progress here.</p>
        ) : (
          <div style={{ height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={timeline}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
                <YAxis allowDecimals={false} stroke="var(--muted)" fontSize={12} />
                <Tooltip contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)' }} />
                <Bar dataKey="count" name="Applications" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="tabs">
          {[{ key: 'all', label: 'All' }, ...STATUSES].map((s) => (
            <button key={s.key} className={`tab ${tab === s.key ? 'active' : ''}`} onClick={() => setTab(s.key)}>
              {s.label} <span className="count">{counts[s.key]}</span>
            </button>
          ))}
        </div>
        <input className="search" placeholder="Search role or company..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {loading ? (
        <p className="muted center">Loading applications...</p>
      ) : visible.length === 0 ? (
        <div className="empty">{apps.length === 0 ? 'No applications yet. Add your first one!' : 'Nothing matches your filters.'}</div>
      ) : (
        <div className="list">
          {visible.map((a) => (
            <div key={a.id} className="card app-row">
              <div className="app-main">
                <strong>{a.role_title}</strong>
                <span className="muted">
                  {a.company_name} · Applied {fmtDate(a.applied_date)}
                  {a.salary_min || a.salary_max ? ` · ${a.salary_min || '?'} – ${a.salary_max || '?'}` : ''}
                </span>
                {a.job_url && (
                  <a href={a.job_url} target="_blank" rel="noreferrer" className="small">View posting ↗</a>
                )}
              </div>
              <div className="app-actions">
                <select value={a.current_status} onChange={(e) => changeStatus(a, e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>{s.label}</option>
                  ))}
                </select>
                <button className="link-btn" onClick={() => setNotesFor(a)}>Notes ({a.notes_count})</button>
                <button className="link-btn" onClick={() => setModal({ app: a })}>Edit</button>
                <button className="link-btn danger" onClick={() => remove(a)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <ApplicationModal
          initial={modal.app}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            reload();
            loadTimeline();
          }}
        />
      )}
      {notesFor && <NotesModal application={notesFor} onClose={() => setNotesFor(null)} onCountChange={updateNotesCount} />}
    </>
  );
}
