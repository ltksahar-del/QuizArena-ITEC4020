'use strict';

const path = require('node:path');
const express = require('express');
const config = require('./src/config.cjs');
const { initDatabase } = require('./src/data/db.cjs');
const quizRepo = require('./src/data/quizRepository.cjs');
const { attachUser } = require('./src/middleware/auth.cjs');
const { requireJsonOnPost } = require('./src/middleware/validate.cjs');
const { errorMiddleware } = require('./src/middleware/errors.cjs');

const authRoutes = require('./src/routes/authRoutes.cjs');
const quizRoutes = require('./src/routes/quizRoutes.cjs');
const aiRoutes = require('./src/routes/aiRoutes.cjs');
const evalRoutes = require('./src/routes/evalRoutes.cjs');

// Initialize SQLite database and seed question bank
initDatabase(config.QUIZ_DB);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Global security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Dynamic client topics bundle (retained for full backwards compatibility)
app.get('/data.js', (_req, res) => {
  res.type('application/javascript').send('const TOPICS = ' + JSON.stringify(quizRepo.getTopicsMeta()) + ';');
});

// Static client assets
app.use(express.static(path.join(__dirname, 'public')));

// API middleware
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use('/api', requireJsonOnPost);
app.use('/api', express.json({ limit: '64kb' }));
app.use('/api', attachUser);

// REST API routes
app.use('/api', authRoutes);
app.use('/api', quizRoutes);
app.use('/api', aiRoutes);
app.use('/api', evalRoutes);

// 404 fallback
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.use((_req, res) => {
  res.status(404).send('Not found');
});

// Centralized error handler
app.use(errorMiddleware);

if (require.main === module) {
  app.listen(config.PORT, config.HOST, () => {
    console.log(`QuizArena: http://${config.HOST === '0.0.0.0' ? 'localhost' : config.HOST}:${config.PORT}`);
  });
}

module.exports = app;
