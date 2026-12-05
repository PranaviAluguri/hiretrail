const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../db/pool');
const { sendVerificationEmail } = require('../utils/emailService');

const strongPassword = (p) =>
  typeof p === 'string' && p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p);

// Email verification is a future enhancement and is OFF by default: users can sign in right after registering.
// Set REQUIRE_EMAIL_VERIFICATION=true (and verify a sending domain in Resend) to turn it on.
const requireVerification = () => process.env.REQUIRE_EMAIL_VERIFICATION === 'true';

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
  if (!strongPassword(password))
    return res.status(400).json({ error: 'Password needs 8+ characters with upper, lower, number and symbol' });
  try {
    const exists = await pool.query('SELECT 1 FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists.rowCount) return res.status(409).json({ error: 'Email already registered' });

    const hash = await bcrypt.hash(password, 10);

    if (!requireVerification()) {
      await pool.query('INSERT INTO users (name, email, password_hash, verified) VALUES ($1,$2,$3,TRUE)', [
        name.trim(),
        email.toLowerCase(),
        hash,
      ]);
      return res.status(201).json({ message: 'Account created. You can sign in now.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const ins = await pool.query(
      'INSERT INTO users (name, email, password_hash, verification_token) VALUES ($1,$2,$3,$4) RETURNING id',
      [name.trim(), email.toLowerCase(), hash, token]
    );
    try {
      const link = `${process.env.API_URL}/api/auth/verify-email?token=${token}`;
      await sendVerificationEmail(email, name, link);
    } catch (mailErr) {
      await pool.query('DELETE FROM users WHERE id = $1', [ins.rows[0].id]);
      console.error(mailErr);
      return res.status(502).json({ error: 'Could not send the verification email. Please try again later.' });
    }
    res.status(201).json({ message: 'Account created. Check your email to verify it.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not create account' });
  }
});

router.get('/verify-email', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('Missing token');
  try {
    const r = await pool.query(
      'UPDATE users SET verified = TRUE, verification_token = NULL WHERE verification_token = $1 RETURNING id',
      [token]
    );
    if (!r.rowCount) return res.status(400).send('Invalid or already used verification link');
    res.redirect(`${process.env.CLIENT_URL}/login?verified=1`);
  } catch (err) {
    console.error(err);
    res.status(500).send('Verification failed');
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  try {
    const r = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    const user = r.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid email or password' });
    if (!user.verified) return res.status(403).json({ error: 'Please verify your email first' });

    const token = jwt.sign({ id: user.id, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;