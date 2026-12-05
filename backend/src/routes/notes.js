const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/authMiddleware');

router.use(auth);

const owns = async (appId, userId) =>
  (await pool.query('SELECT 1 FROM applications WHERE id = $1 AND user_id = $2', [appId, userId])).rowCount > 0;

router.get('/:applicationId', async (req, res) => {
  try {
    if (!(await owns(req.params.applicationId, req.user.id))) return res.status(404).json({ error: 'Application not found' });
    const r = await pool.query('SELECT * FROM notes WHERE application_id = $1 ORDER BY created_at DESC', [req.params.applicationId]);
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load notes' });
  }
});

router.post('/:applicationId', async (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: 'Note cannot be empty' });
  try {
    if (!(await owns(req.params.applicationId, req.user.id))) return res.status(404).json({ error: 'Application not found' });
    const r = await pool.query('INSERT INTO notes (application_id, content) VALUES ($1,$2) RETURNING *', [
      req.params.applicationId,
      content.trim(),
    ]);
    res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not add note' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const r = await pool.query(
      `DELETE FROM notes n USING applications a
       WHERE n.id = $1 AND n.application_id = a.id AND a.user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Note not found' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not delete note' });
  }
});

module.exports = router;
