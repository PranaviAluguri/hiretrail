const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/authMiddleware');

router.use(auth);

const ownsApp = async (appId, userId) =>
  !appId || (await pool.query('SELECT 1 FROM applications WHERE id = $1 AND user_id = $2', [appId, userId])).rowCount > 0;

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT r.*, a.role_title, c.name AS company_name
       FROM resumes r
       LEFT JOIN applications a ON a.id = r.application_id
       LEFT JOIN companies c ON c.id = a.company_id
       WHERE r.user_id = $1 ORDER BY r.updated_at DESC`,
      [req.user.id]
    );
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load resumes' });
  }
});

router.post('/', async (req, res) => {
  const { title, content, application_id } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });
  try {
    if (!(await ownsApp(application_id, req.user.id))) return res.status(400).json({ error: 'Invalid application' });
    const r = await pool.query(
      'INSERT INTO resumes (user_id, application_id, title, content) VALUES ($1,$2,$3,$4) RETURNING *',
      [req.user.id, application_id || null, title.trim(), content]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create resume' });
  }
});

router.put('/:id', async (req, res) => {
  const { title, content, application_id } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });
  try {
    if (!(await ownsApp(application_id, req.user.id))) return res.status(400).json({ error: 'Invalid application' });
    const r = await pool.query(
      `UPDATE resumes SET title=$1, content=$2, application_id=$3, updated_at=NOW()
       WHERE id=$4 AND user_id=$5 RETURNING *`,
      [title.trim(), content, application_id || null, req.params.id, req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Resume not found' });
    res.json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update resume' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const r = await pool.query('DELETE FROM resumes WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    if (!r.rowCount) return res.status(404).json({ error: 'Resume not found' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete resume' });
  }
});

module.exports = router;
