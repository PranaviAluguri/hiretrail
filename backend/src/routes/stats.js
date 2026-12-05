const router = require('express').Router();
const pool = require('../db/pool');
const auth = require('../middleware/authMiddleware');

router.use(auth);

router.get('/summary', async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT current_status, COUNT(*)::int AS count FROM applications WHERE user_id = $1 GROUP BY current_status',
      [req.user.id]
    );
    const summary = { applied: 0, interviewing: 0, offer: 0, rejected: 0, total: 0 };
    r.rows.forEach((row) => {
      summary[row.current_status] = row.count;
      summary.total += row.count;
    });
    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load summary' });
  }
});

// Applications per month (for the bar chart)
router.get('/timeline', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT TO_CHAR(DATE_TRUNC('month', applied_date), 'Mon YYYY') AS month,
              DATE_TRUNC('month', applied_date) AS sort_key, COUNT(*)::int AS count
       FROM applications WHERE user_id = $1
       GROUP BY sort_key ORDER BY sort_key`,
      [req.user.id]
    );
    res.json(r.rows.map(({ month, count }) => ({ month, count })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load timeline' });
  }
});

module.exports = router;
