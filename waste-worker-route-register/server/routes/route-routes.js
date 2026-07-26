const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

/* GET all routes */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const routes = db.prepare('SELECT * FROM routes ORDER BY route_code').all();
    res.json({ success: true, message: 'Routes retrieved successfully', data: routes });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve routes', errors: [err.message] });
  }
});

/* GET route summary */
router.get('/:id/summary', (req, res) => {
  try {
    const db = getDb();
    const routeId = parseInt(req.params.id);

    const route = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId);
    if (!route) {
      return res.status(404).json({ success: false, message: 'Route not found', errors: [] });
    }

    const totalRecords = db.prepare('SELECT COUNT(*) as count FROM daily_records WHERE route_id = ?').get(routeId).count;
    const covered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Covered'").get(routeId).count;
    const partiallyCovered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Partially Covered'").get(routeId).count;
    const notCovered = db.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Not Covered'").get(routeId).count;
    const totalComplaints = db.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?').get(routeId).count;
    const openComplaints = db.prepare("SELECT COUNT(*) as count FROM complaints WHERE route_id = ? AND complaint_status = 'Open'").get(routeId).count;
    const coverageRate = totalRecords > 0 ? ((covered / totalRecords) * 100).toFixed(1) : '0.0';

    res.json({
      success: true,
      message: 'Route summary retrieved',
      data: {
        route,
        totalRecords,
        covered,
        partiallyCovered,
        notCovered,
        totalComplaints,
        openComplaints,
        coverageRate: parseFloat(coverageRate)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve route summary', errors: [err.message] });
  }
});

module.exports = router;
