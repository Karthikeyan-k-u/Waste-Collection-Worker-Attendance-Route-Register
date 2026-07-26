/* ============================================
   validation.js - Form validation utilities
   ============================================ */

const Validation = {
  isNotEmpty(value) {
    return value !== null && value !== undefined && String(value).trim() !== '';
  },

  maxLength(value, max) {
    return String(value).length <= max;
  },

  minLength(value, min) {
    return String(value).trim().length >= min;
  },

  isValidDate(dateStr) {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
  },

  isNotFutureDate(dateStr) {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return date <= today;
  },

  isValidAttendance(status) {
    return ['Present', 'Absent', 'Leave'].includes(status);
  },

  isValidCoverage(status) {
    return ['Covered', 'Partially Covered', 'Not Covered'].includes(status);
  },

  isValidComplaintStatus(status) {
    return ['Open', 'In Progress', 'Resolved'].includes(status);
  },

  validateRecord(data) {
    const errors = {};

    if (!this.isNotEmpty(data.record_date)) {
      errors.record_date = 'Record date is required';
    } else if (!this.isNotFutureDate(data.record_date)) {
      errors.record_date = 'Future dates are not allowed';
    }

    if (!this.isNotEmpty(data.worker_id)) {
      errors.worker_id = 'Worker is required';
    }

    if (!this.isNotEmpty(data.route_id)) {
      errors.route_id = 'Route is required';
    }

    if (!this.isNotEmpty(data.attendance_status)) {
      errors.attendance_status = 'Attendance status is required';
    } else if (!this.isValidAttendance(data.attendance_status)) {
      errors.attendance_status = 'Invalid attendance status';
    }

    if (!this.isNotEmpty(data.coverage_status)) {
      errors.coverage_status = 'Coverage status is required';
    } else if (!this.isValidCoverage(data.coverage_status)) {
      errors.coverage_status = 'Invalid coverage status';
    }

    /* Cross-field validation: Absent/Leave workers cannot have Covered status */
    if (this.isNotEmpty(data.attendance_status) && this.isNotEmpty(data.coverage_status)) {
      if ((data.attendance_status === 'Absent' || data.attendance_status === 'Leave') && data.coverage_status === 'Covered') {
        errors.coverage_status = 'Coverage cannot be Covered if worker is Absent or on Leave';
      }
    }

    if (data.notes && !this.maxLength(data.notes, 250)) {
      errors.notes = 'Notes must not exceed 250 characters';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  },

  validateComplaint(data) {
    const errors = {};

    if (!this.isNotEmpty(data.route_id)) {
      errors.route_id = 'Route is required';
    }

    if (!this.isNotEmpty(data.complaint_date)) {
      errors.complaint_date = 'Complaint date is required';
    } else if (!this.isNotFutureDate(data.complaint_date)) {
      errors.complaint_date = 'Future dates are not allowed';
    }

    if (!this.isNotEmpty(data.description)) {
      errors.description = 'Description is required';
    } else if (!this.minLength(data.description, 5)) {
      errors.description = 'Description must be at least 5 characters';
    } else if (!this.maxLength(data.description, 300)) {
      errors.description = 'Description must not exceed 300 characters';
    }

    if (data.complaint_status && !this.isValidComplaintStatus(data.complaint_status)) {
      errors.complaint_status = 'Invalid complaint status';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  }
};

/* Escape HTML to prevent XSS */
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(String(text)));
  return div.innerHTML;
}
