const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/authMiddleware');

router.use(auth);

// Autocomplete helper: GET /api/companies?q=goo
router.get('/', async (req, res) => {
  try {
    const q = `%${(req.query.q || '').trim()}%`;
    const r = await pool.query('SELECT id, name FROM companies WHERE name ILIKE $1 ORDER BY name LIMIT 10', [q]);
    res.json(r.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load companies' });
  }
});

module.exports = router;
