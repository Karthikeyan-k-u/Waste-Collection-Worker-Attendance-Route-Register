/* ============================================
   new-record.js - New record form logic
   ============================================ */

let workersList = [];
let routesList = [];

/* Populate form dropdowns */
async function loadFormData() {
  try {
    const [workersRes, routesRes] = await Promise.all([
      API.getWorkers(),
      API.getRoutes()
    ]);

    if (workersRes.success) {
      workersList = workersRes.data;
      await WasteDB.cacheWorkers(workersRes.data);
    }
    if (routesRes.success) {
      routesList = routesRes.data;
      await WasteDB.cacheRoutes(routesRes.data);
    }
  } catch (err) {
    /* Fallback to cached data */
    try {
      workersList = await WasteDB.getCachedWorkers();
      routesList = await WasteDB.getCachedRoutes();
    } catch (e) {
      Toast.error('Failed to load form data. Please refresh.');
      return;
    }
  }

  populateWorkerDropdown();
  populateRouteDropdown();
}

function populateWorkerDropdown() {
  const select = document.getElementById('worker-select');
  if (!select) return;
  select.innerHTML = '<option value="">-- Select Worker --</option>';
  workersList.filter(w => w.active_status === 1).forEach(w => {
    const option = document.createElement('option');
    option.value = w.id;
    option.textContent = `${w.worker_name} (${w.employee_code})`;
    select.appendChild(option);
  });
}

function populateRouteDropdown() {
  const select = document.getElementById('route-select');
  if (!select) return;
  select.innerHTML = '<option value="">-- Select Route --</option>';
  routesList.filter(r => r.active_status === 1).forEach(r => {
    const option = document.createElement('option');
    option.value = r.id;
    option.textContent = `${r.route_name} (${r.route_code}) - ${r.ward_name}`;
    select.appendChild(option);
  });
}

/* Notes character counter */
function initNotesCounter() {
  const notesField = document.getElementById('notes-field');
  const counter = document.getElementById('char-count');
  if (!notesField || !counter) return;

  notesField.addEventListener('input', () => {
    const len = notesField.value.length;
    counter.textContent = `${len}/250`;
    counter.className = 'char-count' + (len > 250 ? ' limit' : len > 200 ? ' warn' : '');
  });
}

/* Clear field error */
function clearFieldError(fieldId) {
  const group = document.getElementById(fieldId)?.closest('.form-group');
  if (group) group.classList.remove('has-error');
}

/* Show field error */
function showFieldError(fieldId, message) {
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

/* Clear all errors */
function clearAllErrors() {
  document.querySelectorAll('.form-group.has-error').forEach(g => g.classList.remove('has-error'));
  document.querySelectorAll('.field-error').forEach(e => e.remove());
}

/* Handle form submission */
async function handleFormSubmit(e) {
  e.preventDefault();
  clearAllErrors();

  const data = {
    record_date: document.getElementById('record-date').value,
    worker_id: document.getElementById('worker-select').value,
    route_id: document.getElementById('route-select').value,
    attendance_status: document.getElementById('attendance-select').value,
    coverage_status: document.getElementById('coverage-select').value,
    notes: document.getElementById('notes-field').value
  };

  /* Validate */
  const validation = Validation.validateRecord(data);
  if (!validation.valid) {
    Object.entries(validation.errors).forEach(([field, msg]) => {
      showFieldError(field, msg);
    });
    Toast.error('Please fix the validation errors.');
    return;
  }

  const isOnline = SyncManager.isOnline();
  const clientId = SyncManager.generateClientId();

  const record = {
    client_id: clientId,
    record_date: data.record_date,
    worker_id: parseInt(data.worker_id),
    route_id: parseInt(data.route_id),
    attendance_status: data.attendance_status,
    coverage_status: data.coverage_status,
    notes: data.notes ? data.notes.trim() : null
  };

  try {
    if (isOnline) {
      const result = await API.createRecord(record);
      if (result.success) {
        Toast.success('Record created successfully! (Synced)');
        document.getElementById('record-form').reset();
        document.getElementById('record-date').value = Utils.getTodayDate();
        const counter = document.getElementById('char-count');
        if (counter) counter.textContent = '0/250';
        updateSyncStatus('Synced');
      }
    } else {
      /* Save offline */
      await SyncManager.saveOffline(record);
      Toast.warning('Record saved as Pending (offline mode).');
      document.getElementById('record-form').reset();
      document.getElementById('record-date').value = Utils.getTodayDate();
      const counter = document.getElementById('char-count');
      if (counter) counter.textContent = '0/250';
      updateSyncStatus('Pending');
    }
  } catch (err) {
    if (err.status === 409) {
      Toast.warning(err.message || 'Record already exists for this date, worker, and route.');
    } else if (err.status === 400) {
      (err.errors || []).forEach(msg => Toast.error(msg));
    } else {
      /* Save offline as fallback */
      try {
        await SyncManager.saveOffline(record);
        Toast.warning('Server error. Record saved as Pending locally.');
        updateSyncStatus('Pending');
      } catch (e) {
        Toast.error('Failed to save record. ' + (err.message || ''));
      }
    }
  }
}

/* Update sync status display */
function updateSyncStatus(status) {
  const el = document.getElementById('sync-status');
  if (el) {
    el.innerHTML = Utils.getSyncBadge(status);
    el.style.display = 'block';
  }
}

/* Initialize */
function initNewRecordPage() {
  loadFormData();
  initNotesCounter();

  /* Set default date to today */
  const dateField = document.getElementById('record-date');
  if (dateField) {
    dateField.value = Utils.getTodayDate();
    dateField.max = Utils.getTodayDate();
  }

  /* Form submit */
  const form = document.getElementById('record-form');
  if (form) form.addEventListener('submit', handleFormSubmit);

  /* Clear errors on input */
  ['record-date', 'worker-select', 'route-select', 'attendance-select', 'coverage-select'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => clearFieldError(id));
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNewRecordPage);
} else {
  initNewRecordPage();
}
