import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { STATUSES } from '../utils/constants';

export default function ApplicationModal({ initial, onClose, onSaved }) {
  const editing = Boolean(initial);
  const [form, setForm] = useState({
    company_name: initial?.company_name || '',
    role_title: initial?.role_title || '',
    job_url: initial?.job_url || '',
    salary_min: initial?.salary_min || '',
    salary_max: initial?.salary_max || '',
    current_status: initial?.current_status || 'applied',
    applied_date: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
      };
      const { data } = editing
        ? await api.put(`/applications/${initial.id}`, payload)
        : await api.post('/applications', payload);
      toast.success(editing ? 'Application updated' : 'Application added');
      onSaved(data);
    } catch (err) {
      toast.error(errMsg(err, 'Could not save application'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onSubmit={submit} onMouseDown={(e) => e.stopPropagation()}>
        <h2>{editing ? 'Edit Application' : 'Add Application'}</h2>
        <label>Company</label>
        <input value={form.company_name} onChange={set('company_name')} required autoFocus />
        <label>Role</label>
        <input value={form.role_title} onChange={set('role_title')} required />
        <label>Job URL</label>
        <input type="url" value={form.job_url} onChange={set('job_url')} placeholder="https://..." />
        <div className="row">
          <div>
            <label>Min salary</label>
            <input type="number" min="0" value={form.salary_min} onChange={set('salary_min')} />
          </div>
          <div>
            <label>Max salary</label>
            <input type="number" min="0" value={form.salary_max} onChange={set('salary_max')} />
          </div>
        </div>
        {!editing && (
          <div className="row">
            <div>
              <label>Status</label>
              <select value={form.current_status} onChange={set('current_status')}>
                {STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Applied date</label>
              <input type="date" value={form.applied_date} onChange={set('applied_date')} />
            </div>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
