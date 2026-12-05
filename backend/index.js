require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',') }));
app.use(express.json({ limit: '2mb' })); // resumes are rich-text HTML

// Lightweight endpoint the frontend can ping to wake a sleeping free-tier server
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/applications', require('./src/routes/applications'));
app.use('/api/companies', require('./src/routes/companies'));
app.use('/api/notes', require('./src/routes/notes'));
app.use('/api/resumes', require('./src/routes/resumes'));
app.use('/api/stats', require('./src/routes/stats'));

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET in .env');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`HireTrail API running on port ${PORT}`));
