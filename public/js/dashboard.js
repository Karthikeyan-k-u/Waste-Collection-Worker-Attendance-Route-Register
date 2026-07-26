/* ============================================
   dashboard.js - Dashboard page logic
   ============================================ */

let allRecords = [];
let workersData = [];
let routesData = [];

/* Load dashboard data */
async function loadDashboard() {
  setDashboardLoading(true);

  try {
    const [summaryRes, recordsRes, workersRes, routesRes] = await Promise.all([
      API.getDashboardSummary(),
      API.getRecords({ limit: 200 }),
      API.getWorkers(),
      API.getRoutes()
    ]);

    if (summaryRes.success) renderSummaryCards(summaryRes.data);
    if (recordsRes.success) {
      allRecords = recordsRes.data.records;
      renderRecordsTable(allRecords);
      updateRecordCount(allRecords.length, recordsRes.data.total);
    }
    if (workersRes.success) workersData = workersRes.data;
    if (routesRes.success) routesData = routesRes.data;

    /* Cache data for offline use */
    if (workersRes.success) await WasteDB.cacheWorkers(workersRes.data);
    if (routesRes.success) await WasteDB.cacheRoutes(routesRes.data);

  } catch (err) {
    /* Try loading from IndexedDB cache */
    try {
      const cachedRecords = await WasteDB.getAll ? [] : [];
      if (cachedRecords.length > 0) {
        renderRecordsTable(cachedRecords);
      } else {
        showDashboardError('Failed to load dashboard data. ' + (err.message || ''));
      }
    } catch (e) {
      showDashboardError('Failed to load dashboard data. ' + (err.message || ''));
    }
  } finally {
    setDashboardLoading(false);
  }

  populateRouteFilter();
}

/* Render summary cards */
function renderSummaryCards(data) {
  const grid = document.getElementById('summary-grid');
  if (!grid) return;

  grid.innerHTML = `
    <div class="summary-card info">
      <span class="number">${data.totalRecords}</span>
      <span class="label">Total Records</span>
    </div>
    <div class="summary-card success">
      <span class="number">${data.covered}</span>
      <span class="label">Covered Routes</span>
    </div>
    <div class="summary-card warning">
      <span class="number">${data.partiallyCovered}</span>
      <span class="label">Partially Covered</span>
    </div>
    <div class="summary-card danger">
      <span class="number">${data.notCovered}</span>
      <span class="label">Not Covered Routes</span>
    </div>
    <div class="summary-card danger">
      <span class="number">${data.openComplaints}</span>
      <span class="label">Open Complaints</span>
    </div>
    <div class="summary-card coverage-rate">
      <span class="number">${data.coverageRate}%</span>
      <span class="label">Coverage Rate</span>
    </div>
  `;
}

/* Render records table */
function renderRecordsTable(records) {
  const tableBody = document.getElementById('records-tbody');
  const tableContainer = document.getElementById('table-container');
  const emptyState = document.getElementById('empty-state');
  const errorState = document.getElementById('error-state');

  if (errorState) errorState.style.display = 'none';
  if (!tableBody) return;

  if (records.length === 0) {
    tableContainer.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  tableContainer.style.display = 'block';
  emptyState.style.display = 'none';

  tableBody.innerHTML = records.map(r => `
    <tr>
      <td class="date-cell">${escapeHtml(Utils.formatDate(r.record_date))}</td>
      <td class="worker-cell">${escapeHtml(r.worker_name)}</td>
      <td>${escapeHtml(r.employee_code)}</td>
      <td class="route-cell">${escapeHtml(r.route_name)}</td>
      <td>${escapeHtml(r.route_code)}</td>
      <td>${escapeHtml(r.ward_name)}</td>
      <td class="status-cell">${Utils.getAttendanceBadge(r.attendance_status)}</td>
      <td class="status-cell">${Utils.getCoverageBadge(r.coverage_status)}</td>
      <td>${r.complaint_count || 0}</td>
      <td>${Utils.getSyncBadge(r.sync_status || 'Synced')}</td>
      <td><a href="/record-details.html?id=${r.id}" class="view-btn">View</a></td>
    </tr>
  `).join('');
}

/* Update record count display */
function updateRecordCount(shown, total) {
  const info = document.getElementById('record-count');
  if (info) {
    info.textContent = `Showing ${shown} of ${total} records`;
  }
}

/* Search and filter */
function filterRecords() {
  const search = (document.getElementById('search-input')?.value || '').toLowerCase();
  const dateFilter = document.getElementById('filter-date')?.value || '';
  const attendanceFilter = document.getElementById('filter-attendance')?.value || '';
  const coverageFilter = document.getElementById('filter-coverage')?.value || '';
  const routeFilter = document.getElementById('filter-route')?.value || '';

  let filtered = allRecords.filter(r => {
    if (search) {
      const searchable = `${r.worker_name} ${r.employee_code} ${r.route_name} ${r.route_code} ${r.ward_name}`.toLowerCase();
      if (!searchable.includes(search)) return false;
    }
    if (dateFilter && r.record_date !== dateFilter) return false;
    if (attendanceFilter && r.attendance_status !== attendanceFilter) return false;
    if (coverageFilter && r.coverage_status !== coverageFilter) return false;
    if (routeFilter && String(r.route_id) !== routeFilter) return false;
    return true;
  });

  renderRecordsTable(filtered);
  updateRecordCount(filtered.length, allRecords.length);

  const noResults = document.getElementById('no-results');
  if (noResults) {
    noResults.style.display = filtered.length === 0 && allRecords.length > 0 ? 'block' : 'none';
  }
}

/* Clear all filters */
function clearFilters() {
  document.getElementById('search-input').value = '';
  document.getElementById('filter-date').value = '';
  document.getElementById('filter-attendance').value = '';
  document.getElementById('filter-coverage').value = '';
  document.getElementById('filter-route').value = '';
  renderRecordsTable(allRecords);
  updateRecordCount(allRecords.length, allRecords.length);

  const noResults = document.getElementById('no-results');
  if (noResults) noResults.style.display = 'none';
}

/* Populate route filter dropdown */
function populateRouteFilter() {
  const select = document.getElementById('filter-route');
  if (!select || routesData.length === 0) return;

  routesData.forEach(r => {
    const option = document.createElement('option');
    option.value = r.id;
    option.textContent = `${r.route_name} (${r.route_code})`;
    select.appendChild(option);
  });
}

/* Show/hide loading state */
function setDashboardLoading(isLoading) {
  const loading = document.getElementById('loading-state');
  const tableContainer = document.getElementById('table-container');
  const emptyState = document.getElementById('empty-state');
  if (loading) {
    loading.hidden = !isLoading;
    loading.style.display = isLoading ? 'flex' : 'none';
  }
  if (isLoading) {
    if (tableContainer) tableContainer.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';
  }
}

/* Show error state */
function showDashboardError(msg) {
  const loading = document.getElementById('loading-state');
  const tableContainer = document.getElementById('table-container');
  const errorState = document.getElementById('error-state');
  if (loading) {
    loading.hidden = true;
    loading.style.display = 'none';
  }
  if (tableContainer) tableContainer.style.display = 'none';
  if (errorState) {
    errorState.style.display = 'block';
    errorState.innerHTML = `<div class="error-state"><span class="icon">&#9888;</span><h3>Error Loading Data</h3><p>${escapeHtml(msg)}</p></div>`;
  }
}

/* Sync button handler */
async function handleSync() {
  const btn = document.getElementById('sync-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Syncing...';
  }

  const result = await SyncManager.syncPendingRecords();
  Toast.info(result.message);

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Sync Now';
  }

  if (result.synced > 0) loadDashboard();
}

/* Initialize dashboard */
function initDashboardPage() {
  loadDashboard();

  /* Attach search listener */
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', filterRecords);
  }

  /* Attach filter listeners */
  ['filter-date', 'filter-attendance', 'filter-coverage', 'filter-route'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', filterRecords);
  });

  /* Clear filters button */
  const clearBtn = document.getElementById('clear-filters');
  if (clearBtn) clearBtn.addEventListener('click', clearFilters);

  /* Sync button */
  const syncBtn = document.getElementById('sync-btn');
  if (syncBtn) syncBtn.addEventListener('click', handleSync);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboardPage);
} else {
  initDashboardPage();
}
