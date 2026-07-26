/* ============================================
   record-details.js - Record detail page logic
   ============================================ */

let currentRecord = null;

async function loadRecordDetail() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    showDetailError('No record ID specified.');
    return;
  }

  try {
    const [recordRes, historyRes] = await Promise.all([
      API.getRecord(id),
      API.getRecordHistory(id)
    ]);

    if (!recordRes.success) {
      showDetailError('Record not found.');
      return;
    }

    currentRecord = recordRes.data;
    renderRecordDetail(currentRecord);

    if (historyRes.success) {
      renderCoverageHistory(historyRes.data);
    }

    /* Load route summary */
    const summaryRes = await API.getRouteSummary(currentRecord.route_id);
    if (summaryRes.success) {
      renderRouteSummary(summaryRes.data);
    }

    /* Load complaints for this route */
    const complaintsRes = await API.getComplaints({ route: currentRecord.route_id });
    if (complaintsRes.success) {
      renderRouteComplaints(complaintsRes.data);
    }

  } catch (err) {
    showDetailError('Failed to load record details. ' + (err.message || ''));
  }
}

function renderRecordDetail(r) {
  const container = document.getElementById('detail-content');
  if (!container) return;

  /* Calculate not covered days for this route */
  const notCoveredDays = r.open_complaint_count !== undefined ?
    /* Will be replaced by route summary */ 0 : 0;

  container.innerHTML = `
    <div class="detail-summary">
      <div class="detail-stat">
        <span class="stat-value" style="color: ${r.coverage_status === 'Covered' ? 'var(--color-success)' : r.coverage_status === 'Partially Covered' ? 'var(--color-orange)' : 'var(--color-danger)'}">
          ${escapeHtml(r.coverage_status)}
        </span>
        <span class="stat-label">Coverage Status</span>
      </div>
      <div class="detail-stat">
        <span class="stat-value">${r.complaint_count || 0}</span>
        <span class="stat-label">Route Complaints</span>
      </div>
      <div class="detail-stat">
        <span class="stat-value">${r.open_complaint_count || 0}</span>
        <span class="stat-label">Open Complaints</span>
      </div>
    </div>

    <div class="card">
      <div class="card-header">Record Information</div>
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-label">Record Date</div>
          <div class="detail-value">${escapeHtml(Utils.formatDate(r.record_date))}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Sync Status</div>
          <div class="detail-value">${Utils.getSyncBadge(r.sync_status || 'Synced')}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Worker Name</div>
          <div class="detail-value">${escapeHtml(r.worker_name)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Employee Code</div>
          <div class="detail-value">${escapeHtml(r.employee_code)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Phone Number</div>
          <div class="detail-value">${escapeHtml(r.phone_number || '-')}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Attendance Status</div>
          <div class="detail-value">${Utils.getAttendanceBadge(r.attendance_status)}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">Route Information</div>
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-label">Route Name</div>
          <div class="detail-value">${escapeHtml(r.route_name)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Route Code</div>
          <div class="detail-value">${escapeHtml(r.route_code)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Ward Name</div>
          <div class="detail-value">${escapeHtml(r.ward_name)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Start Point</div>
          <div class="detail-value">${escapeHtml(r.start_point || '-')}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">End Point</div>
          <div class="detail-value">${escapeHtml(r.end_point || '-')}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">Additional Details</div>
      <div class="detail-grid">
        <div class="detail-item detail-full">
          <div class="detail-label">Notes</div>
          <div class="detail-value">${escapeHtml(r.notes || 'No notes')}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Created At</div>
          <div class="detail-value">${Utils.formatDateTime(r.created_at)}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">Updated At</div>
          <div class="detail-value">${Utils.formatDateTime(r.updated_at)}</div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">Update Coverage Status</div>
      <div style="display: flex; gap: var(--space-md); align-items: flex-end; flex-wrap: wrap;">
        <div class="form-group" style="flex: 1; min-width: 200px; margin-bottom: 0;">
          <label for="coverage-update">New Coverage Status</label>
          <select id="coverage-update">
            <option value="Covered" ${r.coverage_status === 'Covered' ? 'selected' : ''}>Covered</option>
            <option value="Partially Covered" ${r.coverage_status === 'Partially Covered' ? 'selected' : ''}>Partially Covered</option>
            <option value="Not Covered" ${r.coverage_status === 'Not Covered' ? 'selected' : ''}>Not Covered</option>
          </select>
        </div>
        <button onclick="updateCoverage()" class="btn btn-primary">Update Coverage</button>
      </div>
    </div>
  `;
}

function renderRouteSummary(data) {
  const container = document.getElementById('route-summary');
  if (!container) return;

  container.innerHTML = `
    <div class="card">
      <div class="card-header">Route Summary - ${escapeHtml(data.route.route_name)}</div>
      <div class="detail-summary">
        <div class="detail-stat">
          <span class="stat-value">${data.totalRecords}</span>
          <span class="stat-label">Total Records</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value" style="color: var(--color-success)">${data.covered}</span>
          <span class="stat-label">Covered Days</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value" style="color: var(--color-orange)">${data.partiallyCovered}</span>
          <span class="stat-label">Partially Covered</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value" style="color: var(--color-danger)">${data.notCovered}</span>
          <span class="stat-label">Not Covered Days</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value">${data.totalComplaints}</span>
          <span class="stat-label">Total Complaints</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value">${data.openComplaints}</span>
          <span class="stat-label">Open Complaints</span>
        </div>
        <div class="detail-stat">
          <span class="stat-value">${data.coverageRate}%</span>
          <span class="stat-label">Route Coverage Rate</span>
        </div>
      </div>
    </div>
  `;
}

function renderCoverageHistory(history) {
  const container = document.getElementById('coverage-history');
  if (!container) return;

  if (history.length === 0) {
    container.innerHTML = '<div class="card"><p style="text-align:center; color: var(--color-text-muted);">No coverage history available.</p></div>';
    return;
  }

  container.innerHTML = `
    <div class="card">
      <div class="card-header">Coverage History</div>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Previous Status</th>
              <th>New Status</th>
              <th>Changed At</th>
            </tr>
          </thead>
          <tbody>
            ${history.map(h => `
              <tr>
                <td>${h.previous_status ? Utils.getCoverageBadge(h.previous_status) : '<em>Initial</em>'}</td>
                <td>${Utils.getCoverageBadge(h.new_status)}</td>
                <td>${Utils.formatDateTime(h.changed_at)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderRouteComplaints(complaints) {
  const container = document.getElementById('route-complaints');
  if (!container) return;

  if (complaints.length === 0) {
    container.innerHTML = '<div class="card"><p style="text-align:center; color: var(--color-text-muted);">No complaints linked to this route.</p></div>';
    return;
  }

  container.innerHTML = `
    <div class="card">
      <div class="card-header">Linked Complaints (${complaints.length})</div>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Date</th>
              <th>Description</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${complaints.map(c => `
              <tr>
                <td>${escapeHtml(c.complaint_code)}</td>
                <td>${escapeHtml(Utils.formatDate(c.complaint_date))}</td>
                <td>${escapeHtml(c.description)}</td>
                <td>${Utils.getComplaintStatusBadge(c.complaint_status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function updateCoverage() {
  if (!currentRecord) return;

  const newStatus = document.getElementById('coverage-update').value;
  if (newStatus === currentRecord.coverage_status) {
    Toast.info('Coverage status is already ' + newStatus);
    return;
  }

  try {
    const result = await API.updateCoverage(currentRecord.id, newStatus);
    if (result.success) {
      Toast.success('Coverage status updated successfully!');
      loadRecordDetail();
    }
  } catch (err) {
    Toast.error('Failed to update coverage. ' + (err.message || ''));
  }
}

function showDetailError(msg) {
  const container = document.getElementById('detail-content');
  if (container) {
    container.innerHTML = `<div class="error-state"><span class="icon">&#9888;</span><h3>Error</h3><p>${escapeHtml(msg)}</p><br><a href="/" class="btn btn-primary">Back to Dashboard</a></div>`;
  }
}

function initRecordDetailsPage() {
  loadRecordDetail();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRecordDetailsPage);
} else {
  initRecordDetailsPage();
}
