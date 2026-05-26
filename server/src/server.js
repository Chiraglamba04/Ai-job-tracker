const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const schedulerService = require('./services/schedulerService');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS with custom origin limits
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({
  origin: clientUrl,
  credentials: true
}));

// Body parser middleware
app.use(express.json());

// Request logger for debugging
app.use((req, res, next) => {
  console.log(`[API REQUEST] ${req.method} ${req.originalUrl}`);
  next();
});

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/ai', aiRoutes);

// Developer check route - Manual reminder trigger
app.get('/api/reminders/trigger', async (req, res) => {
  try {
    await schedulerService.checkRemindersManual();
    res.status(200).json({ message: 'Reminder scanner executed manually. Inspect terminal logs for details.' });
  } catch (error) {
    res.status(500).json({ error: 'Manual trigger failed.', details: error.message });
  }
});

// Server Healthcheck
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

// Global 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Requested endpoint not found.' });
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('[GLOBAL SERVER ERROR]', err.stack);
  res.status(500).json({
    error: 'A critical server error occurred.',
    details: process.env.NODE_ENV !== 'production' ? err.message : undefined
  });
});

// Start listening and initialize cron schedulers
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`✦ Server is running in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`✦ API Gateway: http://localhost:${PORT}`);
  console.log(`✦ Client Portal: ${clientUrl}`);
  console.log(`=======================================================`);
  
  // Start the background cron check for inactive applications
  schedulerService.initializeScheduler();
});
