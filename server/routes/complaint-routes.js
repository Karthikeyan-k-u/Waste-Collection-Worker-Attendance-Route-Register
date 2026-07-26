const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

/* GET all complaints with route info, supports search and filtering */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { search, route, status, date } = req.query;

    let sql = `
      SELECT c.*, r.route_name, r.route_code, r.ward_name
      FROM complaints c
      JOIN routes r ON c.route_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ` AND (c.complaint_code LIKE ? OR r.route_name LIKE ? OR c.description LIKE ?)`;
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    if (route) {
      sql += ` AND c.route_id = ?`;
      params.push(parseInt(route));
    }

    if (status) {
      sql += ` AND c.complaint_status = ?`;
      params.push(status);
    }

    if (date) {
      sql += ` AND c.complaint_date = ?`;
      params.push(date);
    }

    sql += ` ORDER BY c.complaint_date DESC, c.id DESC`;

    const complaints = db.prepare(sql).all(...params);
    res.json({ success: true, message: 'Complaints retrieved successfully', data: complaints });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve complaints', errors: [err.message] });
  }
});

/* POST create a complaint */
router.post('/', (req, res) => {
  try {
    const db = getDb();
    const { route_id, complaint_date, description, complaint_status } = req.body;

    const errors = [];
    if (!route_id) errors.push('route_id is required');
    if (!complaint_date) errors.push('complaint_date is required');
    if (!description) errors.push('description is required');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Missing required fields', errors });
    }

    const validStatuses = ['Open', 'In Progress', 'Resolved'];
    const status = complaint_status || 'Open';
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status', errors: [`Must be one of: ${validStatuses.join(', ')}`] });
    }

    if (description.trim().length < 5 || description.trim().length > 300) {
      return res.status(400).json({ success: false, message: 'Invalid description length', errors: ['Description must be between 5 and 300 characters'] });
    }

    const route = db.prepare('SELECT id FROM routes WHERE id = ?').get(parseInt(route_id));
    if (!route) {
      return res.status(400).json({ success: false, message: 'Route not found', errors: [`No route with id ${route_id}`] });
    }

    /* Generate complaint code: CMP-YYYY-0001 */
    const year = new Date().getFullYear();
    const lastComplaint = db.prepare(
      "SELECT complaint_code FROM complaints WHERE complaint_code LIKE ? ORDER BY id DESC LIMIT 1"
    ).get(`CMP-${year}-%`);

    let nextNumber = 1;
    if (lastComplaint) {
      const lastNum = parseInt(lastComplaint.complaint_code.split('-')[2]);
      nextNumber = lastNum + 1;
    }
    const complaintCode = `CMP-${year}-${String(nextNumber).padStart(4, '0')}`;

    const result = db.prepare(
      `INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status)
       VALUES (?, ?, ?, ?, ?)`
    ).run(complaintCode, parseInt(route_id), complaint_date, description.trim(), status);

    const newComplaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Complaint created successfully', data: newComplaint });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to create complaint', errors: [err.message] });
  }
});

/* PUT update complaint status */
router.put('/:id/status', (req, res) => {
  try {
    const db = getDb();
    const id = parseInt(req.params.id);
    const { complaint_status } = req.body;

    const validStatuses = ['Open', 'In Progress', 'Resolved'];
    if (!complaint_status || !validStatuses.includes(complaint_status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint status',
        errors: [`Must be one of: ${validStatuses.join(', ')}`]
      });
    }

    const complaint = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found', errors: [] });
    }

    db.prepare(
      "UPDATE complaints SET complaint_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(complaint_status, id);

    const updated = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    res.json({ success: true, message: 'Complaint status updated successfully', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update complaint status', errors: [err.message] });
  }
});

module.exports = router;
