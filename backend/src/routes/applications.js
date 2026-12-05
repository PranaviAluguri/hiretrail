const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/authMiddleware');

const STATUSES = ['applied', 'interviewing', 'offer', 'rejected'];
router.use(auth);

const SELECT = `
  SELECT a.id, a.role_title, a.job_url, a.current_status, a.salary_min, a.salary_max,
         a.applied_date, a.updated_at, c.id AS company_id, c.name AS company_name,
         (SELECT COUNT(*)::int FROM notes n WHERE n.application_id = a.id) AS notes_count
  FROM applications a JOIN companies c ON c.id = a.company_id`;

async function findOrCreateCompany(name) {
  const clean = name.trim();
  const found = await pool.query('SELECT id FROM companies WHERE LOWER(name) = LOWER($1)', [clean]);
  if (found.rowCount) return found.rows[0].id;
  const created = await pool.query('INSERT INTO companies (name) VALUES ($1) RETURNING id', [clean]);
  return created.rows[0].id;
}

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(`${SELECT} WHERE a.user_id = $1 ORDER BY a.updated_at DESC`, [req.user.id]);
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load applications' });
  }
});

router.post('/', async (req, res) => {
  const { company_name, role_title, job_url, salary_min, salary_max, current_status, applied_date } = req.body;
  if (!company_name || !role_title) return res.status(400).json({ error: 'Company and role are required' });
  const status = STATUSES.includes(current_status) ? current_status : 'applied';
  try {
    const companyId = await findOrCreateCompany(company_name);
    const ins = await pool.query(
      `INSERT INTO applications (user_id, company_id, role_title, job_url, current_status, salary_min, salary_max, applied_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8, CURRENT_DATE)) RETURNING id`,
      [req.user.id, companyId, role_title.trim(), job_url || null, status, salary_min || null, salary_max || null, applied_date || null]
    );
    const r = await pool.query(`${SELECT} WHERE a.id = $1`, [ins.rows[0].id]);
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create application' });
  }
});

router.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    const r = await pool.query(
      'UPDATE applications SET current_status = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3 RETURNING id',
      [status, req.params.id, req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Application not found' });
    res.json({ id: r.rows[0].id, current_status: status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update status' });
  }
});

router.put('/:id', async (req, res) => {
  const { company_name, role_title, job_url, salary_min, salary_max } = req.body;
  if (!company_name || !role_title) return res.status(400).json({ error: 'Company and role are required' });
  try {
    const companyId = await findOrCreateCompany(company_name);
    const r = await pool.query(
      `UPDATE applications SET company_id=$1, role_title=$2, job_url=$3, salary_min=$4, salary_max=$5, updated_at=NOW()
       WHERE id=$6 AND user_id=$7 RETURNING id`,
      [companyId, role_title.trim(), job_url || null, salary_min || null, salary_max || null, req.params.id, req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Application not found' });
    const out = await pool.query(`${SELECT} WHERE a.id = $1`, [r.rows[0].id]);
    res.json(out.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update application' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const r = await pool.query('DELETE FROM applications WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Application not found' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete application' });
  }
});

module.exports = router;
