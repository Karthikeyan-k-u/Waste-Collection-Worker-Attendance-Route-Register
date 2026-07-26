const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { errorHandler } = require('../middleware/error-handler');

/* GET all records with worker and route info, supports search and filtering */
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { search, date, attendance, coverage, route, sync, page = 1, limit = 50 } = req.query;

    let sql = `
      SELECT dr.*, w.worker_name, w.employee_code, w.phone_number,
             r.route_name, r.route_code, r.ward_name, r.start_point, r.end_point
      FROM daily_records dr
      JOIN workers w ON dr.worker_id = w.id
      JOIN routes r ON dr.route_id = r.id
      WHERE 1=1
    `;
    let countSql = `
      SELECT COUNT(*) as total FROM daily_records dr
      JOIN workers w ON dr.worker_id = w.id
      JOIN routes r ON dr.route_id = r.id
      WHERE 1=1
    `;
    const params = [];
    const countParams = [];

    if (search) {
      const searchClause = ` AND (w.worker_name LIKE ? OR w.employee_code LIKE ? OR r.route_name LIKE ? OR r.route_code LIKE ? OR r.ward_name LIKE ?)`;
      const searchParam = `%${search}%`;
      sql += searchClause;
      countSql += searchClause;
      params.push(searchParam, searchParam, searchParam, searchParam, searchParam);
      countParams.push(searchParam, searchParam, searchParam, searchParam, searchParam);
    }

    if (date) {
      const dateClause = ` AND dr.record_date = ?`;
      sql += dateClause;
      countSql += dateClause;
      params.push(date);
      countParams.push(date);
    }

    if (attendance) {
      const attClause = ` AND dr.attendance_status = ?`;
      sql += attClause;
      countSql += attClause;
      params.push(attendance);
      countParams.push(attendance);
    }

    if (coverage) {
      const covClause = ` AND dr.coverage_status = ?`;
      sql += covClause;
      countSql += covClause;
      params.push(coverage);
      countParams.push(coverage);
    }

    if (route) {
      const routeClause = ` AND dr.route_id = ?`;
      sql += routeClause;
      countSql += routeClause;
      params.push(parseInt(route));
      countParams.push(parseInt(route));
    }

    const total = db.prepare(countSql).get(...countParams).total;

    sql += ` ORDER BY dr.record_date DESC, dr.id DESC`;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    sql += ` LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const records = db.prepare(sql).all(...params);

    /* Add complaint count for each record's route */
    const complaintStmt = db.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?');
    const recordsWithComplaints = records.map(r => {
      const complaintCount = complaintStmt.get(r.route_id).count;
      return { ...r, complaint_count: complaintCount };
    });

    res.json({
      success: true,
      message: 'Records retrieved successfully',
      data: {
        records: recordsWithComplaints,
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve records', errors: [err.message] });
  }
});

/* GET single record by id */
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const id = parseInt(req.params.id);
    const record = db.prepare(`
      SELECT dr.*, w.worker_name, w.employee_code, w.phone_number,
             r.route_name, r.route_code, r.ward_name, r.start_point, r.end_point
      FROM daily_records dr
      JOIN workers w ON dr.worker_id = w.id
      JOIN routes r ON dr.route_id = r.id
      WHERE dr.id = ?
    `).get(id);

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found', errors: [] });
    }

    const complaintCount = db.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?').get(record.route_id).count;
    const openComplaints = db.prepare("SELECT COUNT(*) as count FROM complaints WHERE route_id = ? AND complaint_status = 'Open'").get(record.route_id).count;

    record.complaint_count = complaintCount;
    record.open_complaint_count = openComplaints;

    res.json({ success: true, message: 'Record retrieved successfully', data: record });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve record', errors: [err.message] });
  }
});

/* POST create a new record */
router.post('/', (req, res) => {
  try {
    const db = getDb();
    const { client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes } = req.body;

    const errors = [];
    if (!client_id) errors.push('client_id is required');
    if (!record_date) errors.push('record_date is required');
    if (!worker_id) errors.push('worker_id is required');
    if (!route_id) errors.push('route_id is required');
    if (!attendance_status) errors.push('attendance_status is required');
    if (!coverage_status) errors.push('coverage_status is required');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Missing required fields', errors });
    }

    const validAttendance = ['Present', 'Absent', 'Leave'];
    const validCoverage = ['Covered', 'Partially Covered', 'Not Covered'];

    if (!validAttendance.includes(attendance_status)) {
      return res.status(400).json({ success: false, message: 'Invalid attendance status', errors: [`Must be one of: ${validAttendance.join(', ')}`] });
    }
    if (!validCoverage.includes(coverage_status)) {
      return res.status(400).json({ success: false, message: 'Invalid coverage status', errors: [`Must be one of: ${validCoverage.join(', ')}`] });
    }

    const worker = db.prepare('SELECT id FROM workers WHERE id = ?').get(parseInt(worker_id));
    if (!worker) {
      return res.status(400).json({ success: false, message: 'Worker not found', errors: [`No worker with id ${worker_id}`] });
    }

    const route = db.prepare('SELECT id FROM routes WHERE id = ?').get(parseInt(route_id));
    if (!route) {
      return res.status(400).json({ success: false, message: 'Route not found', errors: [`No route with id ${route_id}`] });
    }

    if ((attendance_status === 'Absent' || attendance_status === 'Leave') && coverage_status === 'Covered') {
      return res.status(400).json({ success: false, message: 'Invalid combination', errors: ['Coverage cannot be Covered if attendance is Absent or Leave'] });
    }

    /* Check for duplicate record */
    const existing = db.prepare(
      'SELECT id FROM daily_records WHERE record_date = ? AND worker_id = ? AND route_id = ?'
    ).get(record_date, parseInt(worker_id), parseInt(route_id));
    if (existing) {
      return res.status(409).json({ success: false, message: 'Duplicate record', errors: ['A record already exists for this date, worker, and route combination'] });
    }

    const trimmedNotes = notes ? notes.trim().substring(0, 250) : null;

    const createRecord = db.transaction(() => {
      const result = db.prepare(
        `INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(client_id, record_date, parseInt(worker_id), parseInt(route_id), attendance_status, coverage_status, trimmedNotes);

      /* Insert initial coverage history */
      db.prepare(
        'INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, NULL, ?)'
      ).run(result.lastInsertRowid, coverage_status);

      return result.lastInsertRowid;
    });

    const newId = createRecord();
    const newRecord = db.prepare('SELECT * FROM daily_records WHERE id = ?').get(newId);

    res.status(201).json({ success: true, message: 'Record created successfully', data: newRecord });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint') && err.message.includes('client_id')) {
      const db = getDb();
      const existing = db.prepare('SELECT * FROM daily_records WHERE client_id = ?').get(req.body.client_id);
      if (existing) {
        return res.status(200).json({ success: true, message: 'Record was already synchronized', data: existing });
      }
    }
    res.status(500).json({ success: false, message: 'Failed to create record', errors: [err.message] });
  }
});

/* POST sync multiple offline records */
router.post('/sync', (req, res) => {
  try {
    const db = getDb();
    const { records } = req.body;

    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: 'No records provided for sync', errors: [] });
    }

    const results = [];

    const syncAll = db.transaction(() => {
      for (const rec of records) {
        const { client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes } = rec;

        /* Check if already synced by client_id */
        const existing = db.prepare('SELECT * FROM daily_records WHERE client_id = ?').get(client_id);
        if (existing) {
          results.push({ client_id, status: 'already_synced', record: existing });
          continue;
        }

        try {
          const trimmedNotes = notes ? notes.trim().substring(0, 250) : null;
          const result = db.prepare(
            `INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(client_id, record_date, parseInt(worker_id), parseInt(route_id), attendance_status, coverage_status, trimmedNotes);

          db.prepare(
            'INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, NULL, ?)'
          ).run(result.lastInsertRowid, coverage_status);

          const newRecord = db.prepare('SELECT * FROM daily_records WHERE id = ?').get(result.lastInsertRowid);
          results.push({ client_id, status: 'synced', record: newRecord });
        } catch (innerErr) {
          results.push({ client_id, status: 'error', error: innerErr.message });
        }
      }
    });

    syncAll();

    const syncedCount = results.filter(r => r.status === 'synced').length;
    const alreadyCount = results.filter(r => r.status === 'already_synced').length;
    const errorCount = results.filter(r => r.status === 'error').length;

    res.json({
      success: true,
      message: `Sync complete: ${syncedCount} synced, ${alreadyCount} already existed, ${errorCount} errors`,
      data: { results, syncedCount, alreadyCount, errorCount }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Sync failed', errors: [err.message] });
  }
});

/* PUT update coverage status */
router.put('/:id/coverage', (req, res) => {
  try {
    const db = getDb();
    const id = parseInt(req.params.id);
    const { coverage_status } = req.body;

    const validCoverage = ['Covered', 'Partially Covered', 'Not Covered'];
    if (!coverage_status || !validCoverage.includes(coverage_status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coverage status',
        errors: [`Must be one of: ${validCoverage.join(', ')}`]
      });
    }

    const record = db.prepare('SELECT * FROM daily_records WHERE id = ?').get(id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found', errors: [] });
    }

    const updateCoverage = db.transaction(() => {
      const previousStatus = record.coverage_status;
      db.prepare(
        "UPDATE daily_records SET coverage_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(coverage_status, id);

      db.prepare(
        'INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, ?, ?)'
      ).run(id, previousStatus, coverage_status);
    });

    updateCoverage();

    const updated = db.prepare('SELECT * FROM daily_records WHERE id = ?').get(id);
    res.json({ success: true, message: 'Coverage status updated successfully', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update coverage status', errors: [err.message] });
  }
});

/* GET coverage history for a record */
router.get('/:id/history', (req, res) => {
  try {
    const db = getDb();
    const id = parseInt(req.params.id);

    const record = db.prepare('SELECT id FROM daily_records WHERE id = ?').get(id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found', errors: [] });
    }

    const history = db.prepare(
      'SELECT * FROM coverage_history WHERE daily_record_id = ? ORDER BY changed_at ASC'
    ).all(id);

    res.json({ success: true, message: 'Coverage history retrieved', data: history });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve coverage history', errors: [err.message] });
  }
});

module.exports = router;
