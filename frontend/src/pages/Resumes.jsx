import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { exportResumePdf } from '../utils/pdf';
import { fmtDate } from '../utils/constants';

export default function Resumes() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/resumes')
      .then(({ data }) => setResumes(data))
      .catch(() => toast.error('Could not load resumes', { id: 'resumes-error' }))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.title}"?`)) return;
    try {
      await api.delete(`/resumes/${r.id}`);
      setResumes(resumes.filter((x) => x.id !== r.id));
      toast.success('Resume deleted');
    } catch (err) {
      toast.error(errMsg(err, 'Could not delete resume'));
    }
  };

  const download = async (r) => {
    try {
      await exportResumePdf(r.title, r.content);
    } catch {
      toast.error('PDF export failed');
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Your Resumes</h1>
        <button className="btn" onClick={() => navigate('/resumes/new')}>+ New Resume</button>
      </div>
      {loading ? (
        <p className="muted center">Loading...</p>
      ) : resumes.length === 0 ? (
        <div className="empty">
          <p>No resumes yet. Create your first one tailored for a specific role.</p>
          <button className="btn" onClick={() => navigate('/resumes/new')}>Create Resume</button>
        </div>
      ) : (
        <div className="grid">
          {resumes.map((r) => (
            <div key={r.id} className="card">
              <h3>{r.title}</h3>
              <p className="muted small">
                {r.role_title ? `Linked: ${r.role_title} @ ${r.company_name}` : 'Not linked to an application'}
              </p>
              <p className="muted small">Updated {fmtDate(r.updated_at)}</p>
              <div className="app-actions">
                <Link className="link-btn" to={`/resumes/${r.id}`}>Edit</Link>
                <button className="link-btn" onClick={() => download(r)}>Download PDF</button>
                <button className="link-btn danger" onClick={() => remove(r)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
