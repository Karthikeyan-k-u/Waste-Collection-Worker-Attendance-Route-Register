const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const path = require('path');
const fs = require('fs');

/* Set test database path BEFORE any other requires that touch database.js */
const testDbPath = path.join(__dirname, '..', '..', 'database', 'test-waste-register.db');
process.env.DB_PATH = testDbPath;

/* Remove stale test database if it exists */
try {
  if (fs.existsSync(testDbPath)) fs.rmSync(testDbPath, { force: true });
} catch (e) {
  /* Windows may keep file handles; try again after a brief pause */
}

const { initializeDatabase } = require('../initialize-database');
const { getDb, closeDb } = require('../database');
const app = require('../server');

/* Setup test database */
before(() => {
  /* Initialize test database with tables */
  initializeDatabase();

  /* Seed test data */
  const db = getDb();
  db.pragma('foreign_keys = ON');

  db.prepare("INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES (?, ?, ?, ?)").run('TEST-001', 'Test Worker 1', '1111111111', 1);
  db.prepare("INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES (?, ?, ?, ?)").run('TEST-002', 'Test Worker 2', '2222222222', 1);

  db.prepare("INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES (?, ?, ?, ?, ?, ?)").run('TR-001', 'Test Route 1', 'Test Ward', 'Start', 'End', 1);
  db.prepare("INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES (?, ?, ?, ?, ?, ?)").run('TR-002', 'Test Route 2', 'Test Ward 2', 'Start 2', 'End 2', 1);

  db.prepare("INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES (?, ?, ?, ?, ?)").run('TC-001', 1, '2026-07-20', 'Test complaint about route coverage', 'Open');
});

after(() => {
  closeDb();
  try {
    if (fs.existsSync(testDbPath)) fs.rmSync(testDbPath, { force: true });
  } catch (e) { /* ignore cleanup errors on Windows */ }
});

describe('API Tests', () => {

  /* Test 1: Valid record is inserted */
  it('should insert a valid record', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-001',
        record_date: '2026-07-25',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered',
        notes: 'Test record'
      });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.data.worker_id, 1);
  });

  /* Test 2: Missing worker ID is rejected */
  it('should reject record with missing worker_id', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-002',
        record_date: '2026-07-25',
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 3: Missing route ID is rejected */
  it('should reject record with missing route_id', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-003',
        record_date: '2026-07-25',
        worker_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 4: Invalid attendance status is rejected */
  it('should reject invalid attendance status', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-004',
        record_date: '2026-07-25',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Late',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 5: Invalid coverage status is rejected */
  it('should reject invalid coverage status', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-005',
        record_date: '2026-07-25',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Fully Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 6: Non-existing worker ID is rejected */
  it('should reject non-existing worker ID', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-006',
        record_date: '2026-07-25',
        worker_id: 9999,
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 7: Non-existing route ID is rejected */
  it('should reject non-existing route ID', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-007',
        record_date: '2026-07-25',
        worker_id: 1,
        route_id: 9999,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 8: Duplicate date, worker and route is rejected */
  it('should reject duplicate date+worker+route', async () => {
    /* First insert */
    await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-dup-a',
        record_date: '2026-07-26',
        worker_id: 2,
        route_id: 2,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });

    /* Duplicate attempt */
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-dup-b',
        record_date: '2026-07-26',
        worker_id: 2,
        route_id: 2,
        attendance_status: 'Absent',
        coverage_status: 'Not Covered'
      });
    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.body.success, false);
  });

  /* Test 9: Duplicate client_id does not create another record */
  it('should not duplicate record with same client_id', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-client-001',
        record_date: '2026-07-24',
        worker_id: 1,
        route_id: 2,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.message.includes('already synchronized'));
  });

  /* Test 10: Valid record inserts after invalid */
  it('should insert valid record after invalid attempt', async () => {
    /* Invalid first (missing worker_id) */
    await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-invalid',
        record_date: '2026-07-27',
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });

    /* Valid after */
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-after-invalid',
        record_date: '2026-07-27',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
  });

  /* Test 11: Updating coverage creates a coverage history entry */
  it('should create coverage history on update', async () => {
    /* Create a record first */
    const createRes = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-coverage-history',
        record_date: '2026-07-28',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Present',
        coverage_status: 'Covered'
      });
    const recordId = createRes.body.data.id;

    /* Update coverage */
    await request(app)
      .put(`/api/records/${recordId}/coverage`)
      .send({ coverage_status: 'Partially Covered' });

    /* Check history */
    const historyRes = await request(app).get(`/api/records/${recordId}/history`);
    assert.strictEqual(historyRes.status, 200);
    assert.ok(historyRes.body.data.length >= 2); /* initial + update */
    assert.strictEqual(historyRes.body.data[0].new_status, 'Covered');
    assert.strictEqual(historyRes.body.data[1].previous_status, 'Covered');
    assert.strictEqual(historyRes.body.data[1].new_status, 'Partially Covered');
  });

  /* Test 12: Complaint validation works */
  it('should validate complaint fields', async () => {
    /* Missing route */
    let res = await request(app)
      .post('/api/complaints')
      .send({
        complaint_date: '2026-07-25',
        description: 'Test complaint description'
      });
    assert.strictEqual(res.status, 400);

    /* Description too short */
    res = await request(app)
      .post('/api/complaints')
      .send({
        route_id: 1,
        complaint_date: '2026-07-25',
        description: 'Hi'
      });
    assert.strictEqual(res.status, 400);

    /* Valid complaint */
    res = await request(app)
      .post('/api/complaints')
      .send({
        route_id: 1,
        complaint_date: '2026-07-25',
        description: 'This is a valid complaint description for testing',
        complaint_status: 'Open'
      });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.success, true);
  });

  /* Test 13: Coverage rate calculation is correct */
  it('should calculate correct coverage rate', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);

    const data = res.body.data;
    const expectedRate = data.totalRecords > 0
      ? parseFloat(((data.covered / data.totalRecords) * 100).toFixed(1))
      : 0;
    assert.strictEqual(data.coverageRate, expectedRate);
  });

  /* Test 14: Route summary calculation is correct */
  it('should calculate correct route summary', async () => {
    const res = await request(app).get('/api/routes/1/summary');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);

    const data = res.body.data;
    assert.strictEqual(data.totalRecords, data.covered + data.partiallyCovered + data.notCovered);

    const expectedRate = data.totalRecords > 0
      ? parseFloat(((data.covered / data.totalRecords) * 100).toFixed(1))
      : 0;
    assert.strictEqual(data.coverageRate, expectedRate);
  });

  /* Additional: Health check */
  it('should return healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
  });

  /* Additional: Get workers */
  it('should return workers list', async () => {
    const res = await request(app).get('/api/workers');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.length >= 2);
  });

  /* Additional: Get routes */
  it('should return routes list', async () => {
    const res = await request(app).get('/api/routes');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.length >= 2);
  });

  /* Additional: Get records */
  it('should return records list', async () => {
    const res = await request(app).get('/api/records');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.records.length > 0);
  });

  /* Additional: Route not found */
  it('should return 404 for non-existing route summary', async () => {
    const res = await request(app).get('/api/routes/9999/summary');
    assert.strictEqual(res.status, 404);
  });

  /* Additional: Record not found */
  it('should return 404 for non-existing record', async () => {
    const res = await request(app).get('/api/records/9999');
    assert.strictEqual(res.status, 404);
  });

  /* Additional: Sync records */
  it('should sync multiple records', async () => {
    const res = await request(app)
      .post('/api/records/sync')
      .send({
        records: [
          {
            client_id: 'sync-client-001',
            record_date: '2026-07-29',
            worker_id: 1,
            route_id: 1,
            attendance_status: 'Present',
            coverage_status: 'Covered',
            notes: 'Synced offline record'
          },
          {
            client_id: 'sync-client-002',
            record_date: '2026-07-29',
            worker_id: 2,
            route_id: 2,
            attendance_status: 'Absent',
            coverage_status: 'Not Covered'
          }
        ]
      });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.data.syncedCount >= 2);
  });

  /* Additional: Sync duplicate detection */
  it('should handle duplicate client_id during sync', async () => {
    const res = await request(app)
      .post('/api/records/sync')
      .send({
        records: [
          {
            client_id: 'sync-client-001',
            record_date: '2026-07-29',
            worker_id: 1,
            route_id: 1,
            attendance_status: 'Present',
            coverage_status: 'Covered'
          }
        ]
      });
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.data.alreadyCount >= 1);
  });

  /* Additional: Absent + Covered validation */
  it('should reject Absent attendance with Covered status', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-absent-covered',
        record_date: '2026-07-30',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Absent',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });

  /* Additional: Leave + Covered validation */
  it('should reject Leave attendance with Covered status', async () => {
    const res = await request(app)
      .post('/api/records')
      .send({
        client_id: 'test-leave-covered',
        record_date: '2026-07-31',
        worker_id: 1,
        route_id: 1,
        attendance_status: 'Leave',
        coverage_status: 'Covered'
      });
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.success, false);
  });
});
