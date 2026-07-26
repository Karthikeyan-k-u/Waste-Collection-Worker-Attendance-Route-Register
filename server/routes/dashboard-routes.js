const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

/* GET dashboard summary */
router.get('/summary', (req, res) => {
  try {
    const db = getDb();

    const totalRecords = db.prepare('SELECT COUNT(*) as count FROM daily_records').get().count;
    const covered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Covered'").get().count;
    const partiallyCovered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Partially Covered'").get().count;
    const notCovered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Not Covered'").get().count;
    const openComplaints = db.prepare("SELECT COUNT(*) as count FROM complaints WHERE complaint_status = 'Open'").get().count;
    const coverageRate = totalRecords > 0 ? ((covered / totalRecords) * 100).toFixed(1) : '0.0';

    res.json({
      success: true,
      message: 'Dashboard summary retrieved',
      data: {
        totalRecords,
        covered,
        partiallyCovered,
        notCovered,
        openComplaints,
        coverageRate: parseFloat(coverageRate)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve dashboard summary', errors: [err.message] });
  }
});

module.exports = router;
