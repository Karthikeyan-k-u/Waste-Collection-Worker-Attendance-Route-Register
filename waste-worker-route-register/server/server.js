require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDb } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

/* Middleware */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* Serve static frontend files */
app.use(express.static(path.join(__dirname, '..', 'public')));

/* Initialize database connection on startup */
getDb();

/* API Routes */
app.use('/api/workers', require('./routes/worker-routes'));
app.use('/api/routes', require('./routes/route-routes'));
app.use('/api/records', require('./routes/record-routes'));
app.use('/api/complaints', require('./routes/complaint-routes'));
app.use('/api/dashboard', require('./routes/dashboard-routes'));

/* Health check */
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', data: { status: 'healthy', timestamp: new Date().toISOString() } });
});

/* Serve index.html for root */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

/* Serve HTML pages */
const pages = ['index', 'new-record', 'record-details', 'complaints'];
pages.forEach(page => {
  app.get(`/${page}`, (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', `${page}.html`));
  });
});

/* 404 handler for API routes */
app.use('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found', errors: [] });
});

/* Global error handler */
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({ success: false, message: 'Internal server error', errors: [err.message] });
});

/* Start server only when not imported for testing */
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
