const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const db = require('./db');

const app = express();

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const allowedOrigins = [
  clientUrl,
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json());

app.use((req, res, next) => {
  console.log(`[API REQUEST] ${req.method} ${req.originalUrl}`);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/ai', aiRoutes);

app.get('/api/reminders/trigger', async (req, res) => {
  try {
    const schedulerService = require('./services/schedulerService');
    await schedulerService.checkRemindersManual();
    res.status(200).json({ message: 'Reminder scanner executed manually. Inspect terminal logs for details.' });
  } catch (error) {
    res.status(500).json({ error: 'Manual trigger failed.', details: error.message });
  }
});

app.get('/health', async (req, res) => {
  try {
    const dbCheck = await db.query('SELECT NOW()');
    res.status(200).json({
      status: 'healthy',
      database: 'connected',
      timestamp: dbCheck.rows[0].now
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      database: 'error',
      details: error.message
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: 'Requested endpoint not found.' });
});

app.use((err, req, res, next) => {
  console.error('[GLOBAL SERVER ERROR]', err.stack);
  res.status(500).json({
    error: 'A critical server error occurred.',
    details: process.env.NODE_ENV !== 'production' ? err.message : undefined
  });
});

module.exports = app;
