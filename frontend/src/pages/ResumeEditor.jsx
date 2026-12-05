import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { exportResumePdf } from '../utils/pdf';

const MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ align: [] }],
    ['link', 'clean'],
  ],
};

export default function ResumeEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [apps, setApps] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/applications').then(({ data }) => setApps(data)).catch(() => {});
    if (!isNew) {
      api
        .get('/resumes')
        .then(({ data }) => {
          const r = data.find((x) => x.id === id);
          if (!r) return navigate('/resumes');
          setTitle(r.title);
          setContent(r.content);
          setApplicationId(r.application_id || '');
        })
        .catch(() => toast.error('Could not load resume'));
    }
  }, [id, isNew, navigate]);

  const save = async () => {
    if (!title.trim()) return toast.error('Give your resume a title');
    if (!content || content === '<p><br></p>') return toast.error('Resume is empty');
    setSaving(true);
    try {
      const payload = { title, content, application_id: applicationId || null };
      if (isNew) await api.post('/resumes', payload);
      else await api.put(`/resumes/${id}`, payload);
      toast.success('Resume saved');
      navigate('/resumes');
    } catch (err) {
      toast.error(errMsg(err, 'Could not save resume'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>{isNew ? 'New Resume' : 'Edit Resume'}</h1>
        <div className="app-actions">
          <button className="btn btn-ghost" onClick={() => navigate('/resumes')}>Back</button>
          <button className="btn btn-ghost" onClick={() => exportResumePdf(title, content).catch(() => toast.error('PDF export failed'))}>
            Export PDF
          </button>
          <button className="btn" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </div>
      </div>
      <div className="card">
        <div className="row">
          <div>
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Frontend Developer - Acme" />
          </div>
          <div>
            <label>Link to application (optional)</label>
            <select value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>
              <option value="">None</option>
              {apps.map((a) => (
                <option key={a.id} value={a.id}>{a.role_title} @ {a.company_name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="editor">
          <ReactQuill theme="snow" value={content} onChange={setContent} modules={MODULES} />
        </div>
      </div>
    </>
  );
}
