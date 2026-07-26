export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, ctx);
    }

    return env.ASSETS.fetch(request);
  }
};

/* ========================================================
   API Router
   ======================================================== */
async function handleApiRequest(request, env, ctx) {
  const url = new URL(request.url);
  const method = request.method;
  const path = url.pathname;

  try {
    /* GET /api/health */
    if (method === 'GET' && path === '/api/health') {
      return jsonResponse({ success: true, message: 'Server is running', data: { status: 'healthy', timestamp: new Date().toISOString() } });
    }

    /* GET /api/workers */
    if (method === 'GET' && path === '/api/workers') {
      return handleGetWorkers(env);
    }

    /* GET /api/routes */
    if (method === 'GET' && path === '/api/routes') {
      return handleGetRoutes(env);
    }

    /* GET /api/dashboard/summary */
    if (method === 'GET' && path === '/api/dashboard/summary') {
      return handleDashboardSummary(env);
    }

    /* GET /api/routes/:id/summary */
    const routeSummaryMatch = path.match(/^\/api\/routes\/(\d+)\/summary$/);
    if (method === 'GET' && routeSummaryMatch) {
      return handleRouteSummary(env, parseInt(routeSummaryMatch[1]));
    }

    /* GET /api/complaints */
    if (method === 'GET' && path === '/api/complaints') {
      return handleGetComplaints(env, url);
    }

    /* POST /api/complaints */
    if (method === 'POST' && path === '/api/complaints') {
      const body = await readJsonBody(request);
      return handleCreateComplaint(env, body);
    }

    /* PUT /api/complaints/:id/status */
    const complaintStatusMatch = path.match(/^\/api\/complaints\/(\d+)\/status$/);
    if (method === 'PUT' && complaintStatusMatch) {
      const body = await readJsonBody(request);
      return handleUpdateComplaintStatus(env, parseInt(complaintStatusMatch[1]), body);
    }

    /* GET /api/records */
    if (method === 'GET' && path === '/api/records') {
      return handleGetRecords(env, url);
    }

    /* POST /api/records/sync */
    if (method === 'POST' && path === '/api/records/sync') {
      const body = await readJsonBody(request);
      return handleSyncRecords(env, body);
    }

    /* POST /api/records */
    if (method === 'POST' && path === '/api/records') {
      const body = await readJsonBody(request);
      return handleCreateRecord(env, body);
    }

    /* GET /api/records/:id/history */
    const historyMatch = path.match(/^\/api\/records\/(\d+)\/history$/);
    if (method === 'GET' && historyMatch) {
      return handleGetHistory(env, parseInt(historyMatch[1]));
    }

    /* PUT /api/records/:id/coverage */
    const coverageMatch = path.match(/^\/api\/records\/(\d+)\/coverage$/);
    if (method === 'PUT' && coverageMatch) {
      const body = await readJsonBody(request);
      return handleUpdateCoverage(env, parseInt(coverageMatch[1]), body);
    }

    /* GET /api/records/:id */
    const recordMatch = path.match(/^\/api\/records\/(\d+)$/);
    if (method === 'GET' && recordMatch) {
      return handleGetRecord(env, parseInt(recordMatch[1]));
    }

    return jsonResponse({ success: false, message: 'API endpoint not found', errors: [] }, 404);
  } catch (err) {
    return jsonResponse({ success: false, message: 'Internal server error', errors: [err.message] }, 500);
  }
}

/* ========================================================
   Helpers
   ======================================================== */
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

/* ========================================================
   Workers
   ======================================================== */
async function handleGetWorkers(env) {
  const { results } = await env.DB.prepare('SELECT * FROM workers ORDER BY employee_code').all();
  return jsonResponse({ success: true, message: 'Workers retrieved successfully', data: results });
}

/* ========================================================
   Routes
   ======================================================== */
async function handleGetRoutes(env) {
  const { results } = await env.DB.prepare('SELECT * FROM routes ORDER BY route_code').all();
  return jsonResponse({ success: true, message: 'Routes retrieved successfully', data: results });
}

/* ========================================================
   Dashboard
   ======================================================== */
async function handleDashboardSummary(env) {
  const total = await env.DB.prepare('SELECT COUNT(*) as count FROM daily_records').first();
  const covered = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Covered'").first();
  const partial = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Partially Covered'").first();
  const notCovered = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE coverage_status = 'Not Covered'").first();
  const openComp = await env.DB.prepare("SELECT COUNT(*) as count FROM complaints WHERE complaint_status = 'Open'").first();

  const totalRecords = total.count;
  const coveredCount = covered.count;
  const coverageRate = totalRecords > 0 ? parseFloat(((coveredCount / totalRecords) * 100).toFixed(1)) : 0.0;

  return jsonResponse({
    success: true,
    message: 'Dashboard summary retrieved',
    data: {
      totalRecords,
      covered: coveredCount,
      partiallyCovered: partial.count,
      notCovered: notCovered.count,
      openComplaints: openComp.count,
      coverageRate
    }
  });
}

async function handleRouteSummary(env, routeId) {
  const route = await env.DB.prepare('SELECT * FROM routes WHERE id = ?').bind(routeId).first();
  if (!route) return jsonResponse({ success: false, message: 'Route not found', errors: [] }, 404);

  const total = await env.DB.prepare('SELECT COUNT(*) as count FROM daily_records WHERE route_id = ?').bind(routeId).first();
  const covered = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Covered'").bind(routeId).first();
  const partial = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Partially Covered'").bind(routeId).first();
  const notCovered = await env.DB.prepare("SELECT COUNT(*) as count FROM daily_records WHERE route_id = ? AND coverage_status = 'Not Covered'").bind(routeId).first();
  const totalComplaints = await env.DB.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?').bind(routeId).first();
  const openComplaints = await env.DB.prepare("SELECT COUNT(*) as count FROM complaints WHERE route_id = ? AND complaint_status = 'Open'").bind(routeId).first();

  const totalRecords = total.count;
  const coveredCount = covered.count;
  const coverageRate = totalRecords > 0 ? parseFloat(((coveredCount / totalRecords) * 100).toFixed(1)) : 0.0;

  return jsonResponse({
    success: true,
    message: 'Route summary retrieved',
    data: {
      route,
      totalRecords,
      covered: coveredCount,
      partiallyCovered: partial.count,
      notCovered: notCovered.count,
      totalComplaints: totalComplaints.count,
      openComplaints: openComplaints.count,
      coverageRate
    }
  });
}

/* ========================================================
   Complaints
   ======================================================== */
async function handleGetComplaints(env, url) {
  const search = url.searchParams.get('search') || '';
  const route = url.searchParams.get('route') || '';
  const status = url.searchParams.get('status') || '';
  const date = url.searchParams.get('date') || '';

  let sql = `SELECT c.*, r.route_name, r.route_code, r.ward_name
    FROM complaints c JOIN routes r ON c.route_id = r.id WHERE 1=1`;
  const params = [];

  if (search) {
    sql += ` AND (c.complaint_code LIKE ? OR r.route_name LIKE ? OR c.description LIKE ?)`;
    const p = `%${search}%`;
    params.push(p, p, p);
  }
  if (route) { sql += ` AND c.route_id = ?`; params.push(parseInt(route)); }
  if (status) { sql += ` AND c.complaint_status = ?`; params.push(status); }
  if (date) { sql += ` AND c.complaint_date = ?`; params.push(date); }

  sql += ` ORDER BY c.complaint_date DESC, c.id DESC`;

  const stmt = params.length > 0 ? env.DB.prepare(sql).bind(...params) : env.DB.prepare(sql);
  const { results } = await stmt.all();
  return jsonResponse({ success: true, message: 'Complaints retrieved successfully', data: results });
}

async function handleCreateComplaint(env, body) {
  const { route_id, complaint_date, description, complaint_status } = body;
  const errors = [];
  if (!route_id) errors.push('route_id is required');
  if (!complaint_date) errors.push('complaint_date is required');
  if (!description) errors.push('description is required');
  if (errors.length > 0) return jsonResponse({ success: false, message: 'Missing required fields', errors }, 400);

  const validStatuses = ['Open', 'In Progress', 'Resolved'];
  const st = complaint_status || 'Open';
  if (!validStatuses.includes(st)) return jsonResponse({ success: false, message: 'Invalid complaint status', errors: [`Must be one of: ${validStatuses.join(', ')}`] }, 400);

  const desc = (description || '').trim();
  if (desc.length < 5 || desc.length > 300) return jsonResponse({ success: false, message: 'Invalid description length', errors: ['Description must be between 5 and 300 characters'] }, 400);

  const route = await env.DB.prepare('SELECT id FROM routes WHERE id = ?').bind(parseInt(route_id)).first();
  if (!route) return jsonResponse({ success: false, message: 'Route not found', errors: [`No route with id ${route_id}`] }, 400);

  /* Generate complaint code */
  const year = new Date().getFullYear();
  const last = await env.DB.prepare("SELECT complaint_code FROM complaints WHERE complaint_code LIKE ? ORDER BY id DESC LIMIT 1").bind(`CMP-${year}-%`).first();
  let nextNum = 1;
  if (last) nextNum = parseInt(last.complaint_code.split('-')[2]) + 1;
  const code = `CMP-${year}-${String(nextNum).padStart(4, '0')}`;

  const result = await env.DB.prepare(
    `INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES (?, ?, ?, ?, ?)`
  ).bind(code, parseInt(route_id), complaint_date, desc, st).run();

  const newComplaint = await env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(result.meta.last_row_id).first();
  return jsonResponse({ success: true, message: 'Complaint created successfully', data: newComplaint }, 201);
}

async function handleUpdateComplaintStatus(env, id, body) {
  const { complaint_status } = body;
  const validStatuses = ['Open', 'In Progress', 'Resolved'];
  if (!complaint_status || !validStatuses.includes(complaint_status)) {
    return jsonResponse({ success: false, message: 'Invalid complaint status', errors: [`Must be one of: ${validStatuses.join(', ')}`] }, 400);
  }

  const complaint = await env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(id).first();
  if (!complaint) return jsonResponse({ success: false, message: 'Complaint not found', errors: [] }, 404);

  await env.DB.prepare("UPDATE complaints SET complaint_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(complaint_status, id).run();
  const updated = await env.DB.prepare('SELECT * FROM complaints WHERE id = ?').bind(id).first();
  return jsonResponse({ success: true, message: 'Complaint status updated successfully', data: updated });
}

/* ========================================================
   Records
   ======================================================== */
async function handleGetRecords(env, url) {
  const search = url.searchParams.get('search') || '';
  const date = url.searchParams.get('date') || '';
  const attendance = url.searchParams.get('attendance') || '';
  const coverage = url.searchParams.get('coverage') || '';
  const route = url.searchParams.get('route') || '';
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '200');

  let where = 'WHERE 1=1';
  const params = [];

  if (search) {
    where += ` AND (w.worker_name LIKE ? OR w.employee_code LIKE ? OR r.route_name LIKE ? OR r.route_code LIKE ? OR r.ward_name LIKE ?)`;
    const p = `%${search}%`;
    params.push(p, p, p, p, p);
  }
  if (date) { where += ` AND dr.record_date = ?`; params.push(date); }
  if (attendance) { where += ` AND dr.attendance_status = ?`; params.push(attendance); }
  if (coverage) { where += ` AND dr.coverage_status = ?`; params.push(coverage); }
  if (route) { where += ` AND dr.route_id = ?`; params.push(parseInt(route)); }

  const countStmt = env.DB.prepare(`SELECT COUNT(*) as total FROM daily_records dr JOIN workers w ON dr.worker_id = w.id JOIN routes r ON dr.route_id = r.id ${where}`);
  const countResult = params.length > 0 ? await countStmt.bind(...params).first() : await countStmt.first();
  const total = countResult.total;

  const offset = (page - 1) * limit;
  let dataSql = `SELECT dr.*, w.worker_name, w.employee_code, w.phone_number,
    r.route_name, r.route_code, r.ward_name, r.start_point, r.end_point
    FROM daily_records dr JOIN workers w ON dr.worker_id = w.id JOIN routes r ON dr.route_id = r.id
    ${where} ORDER BY dr.record_date DESC, dr.id DESC LIMIT ? OFFSET ?`;
  const dataParams = [...params, limit, offset];
  const { results: records } = await env.DB.prepare(dataSql).bind(...dataParams).all();

  /* Add complaint counts */
  const enriched = [];
  for (const r of records) {
    const cc = await env.DB.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?').bind(r.route_id).first();
    enriched.push({ ...r, complaint_count: cc.count });
  }

  return jsonResponse({
    success: true, message: 'Records retrieved successfully',
    data: { records: enriched, total, page, limit, totalPages: Math.ceil(total / limit) }
  });
}

async function handleGetRecord(env, id) {
  const record = await env.DB.prepare(`SELECT dr.*, w.worker_name, w.employee_code, w.phone_number,
    r.route_name, r.route_code, r.ward_name, r.start_point, r.end_point
    FROM daily_records dr JOIN workers w ON dr.worker_id = w.id JOIN routes r ON dr.route_id = r.id
    WHERE dr.id = ?`).bind(id).first();

  if (!record) return jsonResponse({ success: false, message: 'Record not found', errors: [] }, 404);

  const cc = await env.DB.prepare('SELECT COUNT(*) as count FROM complaints WHERE route_id = ?').bind(record.route_id).first();
  const oc = await env.DB.prepare("SELECT COUNT(*) as count FROM complaints WHERE route_id = ? AND complaint_status = 'Open'").bind(record.route_id).first();
  record.complaint_count = cc.count;
  record.open_complaint_count = oc.count;

  return jsonResponse({ success: true, message: 'Record retrieved successfully', data: record });
}

async function handleCreateRecord(env, body) {
  const { client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes } = body;
  const errors = [];
  if (!client_id) errors.push('client_id is required');
  if (!record_date) errors.push('record_date is required');
  if (!worker_id) errors.push('worker_id is required');
  if (!route_id) errors.push('route_id is required');
  if (!attendance_status) errors.push('attendance_status is required');
  if (!coverage_status) errors.push('coverage_status is required');
  if (errors.length > 0) return jsonResponse({ success: false, message: 'Missing required fields', errors }, 400);

  const validAtt = ['Present', 'Absent', 'Leave'];
  const validCov = ['Covered', 'Partially Covered', 'Not Covered'];
  if (!validAtt.includes(attendance_status)) return jsonResponse({ success: false, message: 'Invalid attendance status', errors: [`Must be one of: ${validAtt.join(', ')}`] }, 400);
  if (!validCov.includes(coverage_status)) return jsonResponse({ success: false, message: 'Invalid coverage status', errors: [`Must be one of: ${validCov.join(', ')}`] }, 400);

  const worker = await env.DB.prepare('SELECT id FROM workers WHERE id = ?').bind(parseInt(worker_id)).first();
  if (!worker) return jsonResponse({ success: false, message: 'Worker not found', errors: [`No worker with id ${worker_id}`] }, 400);

  const route = await env.DB.prepare('SELECT id FROM routes WHERE id = ?').bind(parseInt(route_id)).first();
  if (!route) return jsonResponse({ success: false, message: 'Route not found', errors: [`No route with id ${route_id}`] }, 400);

  if ((attendance_status === 'Absent' || attendance_status === 'Leave') && coverage_status === 'Covered') {
    return jsonResponse({ success: false, message: 'Invalid combination', errors: ['Coverage cannot be Covered if attendance is Absent or Leave'] }, 400);
  }

  /* Check client_id duplicate */
  const existingByClient = await env.DB.prepare('SELECT * FROM daily_records WHERE client_id = ?').bind(client_id).first();
  if (existingByClient) {
    return jsonResponse({ success: true, message: 'Record was already synchronized', data: existingByClient });
  }

  /* Check unique date+worker+route */
  const existing = await env.DB.prepare('SELECT id FROM daily_records WHERE record_date = ? AND worker_id = ? AND route_id = ?')
    .bind(record_date, parseInt(worker_id), parseInt(route_id)).first();
  if (existing) return jsonResponse({ success: false, message: 'Duplicate record', errors: ['A record already exists for this date, worker, and route combination'] }, 409);

  const trimmedNotes = notes ? String(notes).trim().substring(0, 250) : null;

  const batch = [
    env.DB.prepare(`INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(client_id, record_date, parseInt(worker_id), parseInt(route_id), attendance_status, coverage_status, trimmedNotes)
  ];

  const results = await env.DB.batch(batch);
  const newId = results[0].meta.last_row_id;

  await env.DB.prepare('INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, NULL, ?)').bind(newId, coverage_status).run();

  const newRecord = await env.DB.prepare('SELECT * FROM daily_records WHERE id = ?').bind(newId).first();
  return jsonResponse({ success: true, message: 'Record created successfully', data: newRecord }, 201);
}

async function handleSyncRecords(env, body) {
  const { records } = body;
  if (!records || !Array.isArray(records) || records.length === 0) {
    return jsonResponse({ success: false, message: 'No records provided for sync', errors: [] }, 400);
  }

  const results = [];
  const statements = [];

  for (const rec of records) {
    const { client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes } = rec;

    const existing = await env.DB.prepare('SELECT * FROM daily_records WHERE client_id = ?').bind(client_id).first();
    if (existing) {
      results.push({ client_id, status: 'already_synced', record: existing });
      continue;
    }

    const trimmedNotes = notes ? String(notes).trim().substring(0, 250) : null;
    const insertResult = await env.DB.prepare(
      `INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(client_id, record_date, parseInt(worker_id), parseInt(route_id), attendance_status, coverage_status, trimmedNotes).run();

    const newId = insertResult.meta.last_row_id;
    await env.DB.prepare('INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, NULL, ?)').bind(newId, coverage_status).run();

    const newRecord = await env.DB.prepare('SELECT * FROM daily_records WHERE id = ?').bind(newId).first();
    results.push({ client_id, status: 'synced', record: newRecord });
  }

  const syncedCount = results.filter(r => r.status === 'synced').length;
  const alreadyCount = results.filter(r => r.status === 'already_synced').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  return jsonResponse({
    success: true,
    message: `Sync complete: ${syncedCount} synced, ${alreadyCount} already existed, ${errorCount} errors`,
    data: { results, syncedCount, alreadyCount, errorCount }
  });
}

async function handleUpdateCoverage(env, id, body) {
  const { coverage_status } = body;
  const validCov = ['Covered', 'Partially Covered', 'Not Covered'];
  if (!coverage_status || !validCov.includes(coverage_status)) {
    return jsonResponse({ success: false, message: 'Invalid coverage status', errors: [`Must be one of: ${validCov.join(', ')}`] }, 400);
  }

  const record = await env.DB.prepare('SELECT * FROM daily_records WHERE id = ?').bind(id).first();
  if (!record) return jsonResponse({ success: false, message: 'Record not found', errors: [] }, 404);

  const previousStatus = record.coverage_status;
  await env.DB.prepare("UPDATE daily_records SET coverage_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(coverage_status, id).run();
  await env.DB.prepare('INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (?, ?, ?)').bind(id, previousStatus, coverage_status).run();

  const updated = await env.DB.prepare('SELECT * FROM daily_records WHERE id = ?').bind(id).first();
  return jsonResponse({ success: true, message: 'Coverage status updated successfully', data: updated });
}

async function handleGetHistory(env, id) {
  const record = await env.DB.prepare('SELECT id FROM daily_records WHERE id = ?').bind(id).first();
  if (!record) return jsonResponse({ success: false, message: 'Record not found', errors: [] }, 404);

  const { results } = await env.DB.prepare('SELECT * FROM coverage_history WHERE daily_record_id = ? ORDER BY changed_at ASC').bind(id).all();
  return jsonResponse({ success: true, message: 'Coverage history retrieved', data: results });
}
