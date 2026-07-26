/* ============================================
   app.js - Global app initialization and utils
   ============================================ */

/* Toast notification system */
const Toast = {
  show(message, type = 'info', duration = 3000) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error', 5000); },
  warning(msg) { this.show(msg, 'warning', 4000); },
  info(msg) { this.show(msg, 'info'); }
};

/* Utility functions */
const Utils = {
  formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  formatDateTime(dtStr) {
    if (!dtStr) return '-';
    const d = new Date(dtStr);
    return d.toLocaleString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  },

  getTodayDate() {
    const today = new Date();
    return today.toISOString().split('T')[0];
  },

  getAttendanceBadge(status) {
    const map = {
      'Present': 'badge-success',
      'Absent': 'badge-danger',
      'Leave': 'badge-warning'
    };
    return `<span class="badge ${map[status] || 'badge-secondary'}">${escapeHtml(status)}</span>`;
  },

  getCoverageBadge(status) {
    const map = {
      'Covered': 'badge-success',
      'Partially Covered': 'badge-warning',
      'Not Covered': 'badge-danger'
    };
    return `<span class="badge ${map[status] || 'badge-secondary'}">${escapeHtml(status)}</span>`;
  },

  getComplaintStatusBadge(status) {
    const map = {
      'Open': 'badge-danger',
      'In Progress': 'badge-warning',
      'Resolved': 'badge-success'
    };
    return `<span class="badge ${map[status] || 'badge-secondary'}">${escapeHtml(status)}</span>`;
  },

  getSyncBadge(status) {
    const map = {
      'Synced': 'sync-badge synced',
      'Pending': 'sync-badge pending',
      'Sync Error': 'sync-badge error'
    };
    const classStr = map[status] || 'sync-badge pending';
    return `<span class="${classStr}"><span class="dot"></span> ${escapeHtml(status)}</span>`;
  }
};

/* Mobile menu toggle */
function initMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const navContent = document.querySelector('.nav-content');
  if (toggle && navContent) {
    toggle.addEventListener('click', () => {
      navContent.classList.toggle('open');
    });
  }
}

function highlightActiveNav() {
  const path = window.location.pathname;
  const links = document.querySelectorAll('.nav a');
  links.forEach(link => {
    link.classList.remove('active');
    const href = link.getAttribute('href');
    if (href === path) {
      link.classList.add('active');
    } else if ((path === '/' || path === '/index.html') && (href === '/index.html' || href === '/')) {
      link.classList.add('active');
    }
  });
}

/* Initialize common elements */
function initApp() {
  initMobileMenu();
  highlightActiveNav();
  SyncManager.updateNetworkBanner();

  /* Listen for online/offline events */
  window.addEventListener('online', () => {
    SyncManager.updateNetworkBanner();
    Toast.success('You are online. Attempting to sync pending records...');
    SyncManager.syncPendingRecords().then(result => {
      if (result.synced > 0) {
        Toast.success(result.message);
        /* Refresh dashboard if on dashboard page */
        if (typeof loadDashboard === 'function') loadDashboard();
      }
    });
  });

  window.addEventListener('offline', () => {
    SyncManager.updateNetworkBanner();
    Toast.warning('You are offline. New records will be saved as pending.');
  });

  /* Register Service Worker */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' })
      .then(reg => console.log('Service Worker registered:', reg.scope))
      .catch(err => console.log('Service Worker registration failed:', err));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
