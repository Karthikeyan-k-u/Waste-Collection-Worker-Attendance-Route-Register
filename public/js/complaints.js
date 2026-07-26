/* ============================================
   complaints.js - Complaints page logic
   ============================================ */

let allComplaints = [];
let routesForDropdown = [];

async function loadComplaints() {
  setComplaintsLoading(true);

  try {
    const [complaintsRes, routesRes] = await Promise.all([
      API.getComplaints(),
      API.getRoutes()
    ]);

    if (complaintsRes.success) {
      allComplaints = complaintsRes.data;
      renderComplaintsTable(allComplaints);
      updateComplaintCount(allComplaints.length);
    }

    if (routesRes.success) {
      routesForDropdown = routesRes.data;
      populateComplaintRouteDropdown();
    }
  } catch (err) {
    showComplaintsError('Failed to load complaints. ' + (err.message || ''));
  } finally {
    setComplaintsLoading(false);
  }
}

function renderComplaintsTable(complaints) {
  const tbody = document.getElementById('complaints-tbody');
  const tableContainer = document.getElementById('complaints-table-container');
  const emptyState = document.getElementById('complaints-empty');

  if (!tbody) return;

  if (complaints.length === 0) {
    if (tableContainer) tableContainer.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (tableContainer) tableContainer.style.display = 'block';
  if (emptyState) emptyState.style.display = 'none';

  tbody.innerHTML = complaints.map(c => `
    <tr>
      <td>${escapeHtml(c.complaint_code)}</td>
      <td>${escapeHtml(Utils.formatDate(c.complaint_date))}</td>
      <td>${escapeHtml(c.route_name)}</td>
      <td>${escapeHtml(c.ward_name)}</td>
      <td title="${escapeHtml(c.description)}">${escapeHtml(c.description.length > 50 ? c.description.substring(0, 50) + '...' : c.description)}</td>
      <td>${Utils.getComplaintStatusBadge(c.complaint_status)}</td>
      <td>
        <select class="btn btn-sm btn-outline" onchange="handleStatusUpdate(${c.id}, this.value)" ${c.complaint_status === 'Resolved' ? 'disabled' : ''}>
          <option value="Open" ${c.complaint_status === 'Open' ? 'selected' : ''}>Open</option>
          <option value="In Progress" ${c.complaint_status === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Resolved" ${c.complaint_status === 'Resolved' ? 'selected' : ''}>Resolved</option>
        </select>
      </td>
    </tr>
  `).join('');
}

function updateComplaintCount(count) {
  const el = document.getElementById('complaint-count');
  if (el) el.textContent = `Showing ${count} complaints`;
}

function populateComplaintRouteDropdown() {
  const selects = document.querySelectorAll('#complaint-route-select, #filter-complaint-route');
  selects.forEach(select => {
    if (!select) return;
    const firstOption = select.querySelector('option[value=""]');
    select.innerHTML = '';
    if (firstOption) select.appendChild(firstOption);
    else {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'All Routes';
      select.appendChild(opt);
    }
    routesForDropdown.forEach(r => {
      const option = document.createElement('option');
      option.value = r.id;
      option.textContent = `${r.route_name} (${r.route_code}) - ${r.ward_name}`;
      select.appendChild(option);
    });
  });
}

/* Search and filter complaints */
function filterComplaints() {
  const search = (document.getElementById('complaint-search')?.value || '').toLowerCase();
  const routeFilter = document.getElementById('filter-complaint-route')?.value || '';
  const statusFilter = document.getElementById('filter-complaint-status')?.value || '';
  const dateFilter = document.getElementById('filter-complaint-date')?.value || '';

  let filtered = allComplaints.filter(c => {
    if (search) {
      const searchable = `${c.complaint_code} ${c.route_name} ${c.description}`.toLowerCase();
      if (!searchable.includes(search)) return false;
    }
    if (routeFilter && String(c.route_id) !== routeFilter) return false;
    if (statusFilter && c.complaint_status !== statusFilter) return false;
    if (dateFilter && c.complaint_date !== dateFilter) return false;
    return true;
  });

  renderComplaintsTable(filtered);
  updateComplaintCount(filtered.length);
}

function clearComplaintFilters() {
  document.getElementById('complaint-search').value = '';
  document.getElementById('filter-complaint-route').value = '';
  document.getElementById('filter-complaint-status').value = '';
  document.getElementById('filter-complaint-date').value = '';
  renderComplaintsTable(allComplaints);
  updateComplaintCount(allComplaints.length);
}

/* Update complaint status */
async function handleStatusUpdate(id, newStatus) {
  try {
    const result = await API.updateComplaintStatus(id, newStatus);
    if (result.success) {
      Toast.success('Complaint status updated!');
      loadComplaints();
    }
  } catch (err) {
    Toast.error('Failed to update status. ' + (err.message || ''));
    loadComplaints();
  }
}

/* Handle new complaint form submission */
async function handleComplaintSubmit(e) {
  e.preventDefault();
  clearComplaintFormErrors();

  const data = {
    route_id: document.getElementById('complaint-route-select').value,
    complaint_date: document.getElementById('complaint-date').value,
    description: document.getElementById('complaint-description').value,
    complaint_status: document.getElementById('complaint-status-select').value
  };

  const validation = Validation.validateComplaint(data);
  if (!validation.valid) {
    Object.entries(validation.errors).forEach(([field, msg]) => {
      showComplaintFieldError(field, msg);
    });
    Toast.error('Please fix the validation errors.');
    return;
  }

  try {
    const result = await API.createComplaint({
      route_id: parseInt(data.route_id),
      complaint_date: data.complaint_date,
      description: data.description.trim(),
      complaint_status: data.complaint_status || 'Open'
    });

    if (result.success) {
      Toast.success('Complaint registered successfully!');
      document.getElementById('complaint-form').reset();
      document.getElementById('complaint-date').value = Utils.getTodayDate();
      loadComplaints();
    }
  } catch (err) {
    if (err.errors) {
      err.errors.forEach(msg => Toast.error(msg));
    } else {
      Toast.error('Failed to create complaint. ' + (err.message || ''));
    }
  }
}

function showComplaintFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  if (!field) return;
  const group = field.closest('.form-group');
  if (group) {
    group.classList.add('has-error');
    let errorEl = group.querySelector('.field-error');
    if (!errorEl) {
      errorEl = document.createElement('span');
      errorEl.className = 'field-error';
      group.appendChild(errorEl);
    }
    errorEl.textContent = message;
  }
}

function clearComplaintFormErrors() {
  document.querySelectorAll('#complaint-form .form-group.has-error').forEach(g => g.classList.remove('has-error'));
  document.querySelectorAll('#complaint-form .field-error').forEach(e => e.remove());
}

function setComplaintsLoading(isLoading) {
  const loading = document.getElementById('complaints-loading');
  const tableContainer = document.getElementById('complaints-table-container');
  const emptyState = document.getElementById('complaints-empty');
  if (loading) {
    loading.hidden = !isLoading;
    loading.style.display = isLoading ? 'flex' : 'none';
  }
  if (isLoading) {
    if (tableContainer) tableContainer.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';
  }
}

function showComplaintsError(msg) {
  const loading = document.getElementById('complaints-loading');
  const tableContainer = document.getElementById('complaints-table-container');
  if (loading) {
    loading.hidden = false;
    loading.style.display = 'flex';
    loading.innerHTML = `<div class="error-state"><span class="icon">&#9888;</span><h3>Error</h3><p>${escapeHtml(msg)}</p></div>`;
  }
  if (tableContainer) tableContainer.style.display = 'none';
}

/* Initialize */
function initComplaintsPage() {
  loadComplaints();

  /* Set default date */
  const dateField = document.getElementById('complaint-date');
  if (dateField) {
    dateField.value = Utils.getTodayDate();
    dateField.max = Utils.getTodayDate();
  }

  /* Search listener */
  const searchInput = document.getElementById('complaint-search');
  if (searchInput) searchInput.addEventListener('input', filterComplaints);

  /* Filter listeners */
  ['filter-complaint-route', 'filter-complaint-status', 'filter-complaint-date'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', filterComplaints);
  });

  /* Clear filters */
  const clearBtn = document.getElementById('clear-complaint-filters');
  if (clearBtn) clearBtn.addEventListener('click', clearComplaintFilters);

  /* Form submit */
  const form = document.getElementById('complaint-form');
  if (form) form.addEventListener('submit', handleComplaintSubmit);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initComplaintsPage);
} else {
  initComplaintsPage();
}
