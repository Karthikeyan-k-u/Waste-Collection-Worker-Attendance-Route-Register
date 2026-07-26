const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

/* GET all workers */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const workers = db.prepare('SELECT * FROM workers ORDER BY employee_code').all();
    res.json({ success: true, message: 'Workers retrieved successfully', data: workers });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve workers', errors: [err.message] });
  }
});

module.exports = router;
