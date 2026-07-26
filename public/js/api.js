/* ============================================
   api.js - API communication layer
   ============================================ */

const API = {
  baseUrl: '/api',

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: { 'Content-Type': 'application/json' },
      ...options
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw { status: response.status, ...data };
      }

      return data;
    } catch (err) {
      if (err.status) throw err;
      throw { success: false, message: 'Network error. Please check your connection.', errors: [err.message] };
    }
  },

  /* Workers */
  async getWorkers() {
    return this.request('/workers');
  },

  /* Routes */
  async getRoutes() {
    return this.request('/routes');
  },

  async getRouteSummary(routeId) {
    return this.request(`/routes/${routeId}/summary`);
  },

  /* Records */
  async getRecords(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/records${query ? '?' + query : ''}`);
  },

  async getRecord(id) {
    return this.request(`/records/${id}`);
  },

  async createRecord(record) {
    return this.request('/records', {
      method: 'POST',
      body: JSON.stringify(record)
    });
  },

  async syncRecords(records) {
    return this.request('/records/sync', {
      method: 'POST',
      body: JSON.stringify({ records })
    });
  },

  async updateCoverage(id, coverageStatus) {
    return this.request(`/records/${id}/coverage`, {
      method: 'PUT',
      body: JSON.stringify({ coverage_status: coverageStatus })
    });
  },

  async getRecordHistory(id) {
    return this.request(`/records/${id}/history`);
  },

  /* Complaints */
  async getComplaints(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/complaints${query ? '?' + query : ''}`);
  },

  async createComplaint(complaint) {
    return this.request('/complaints', {
      method: 'POST',
      body: JSON.stringify(complaint)
    });
  },

  async updateComplaintStatus(id, status) {
    return this.request(`/complaints/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ complaint_status: status })
    });
  },

  /* Dashboard */
  async getDashboardSummary() {
    return this.request('/dashboard/summary');
  },

  /* Health */
  async healthCheck() {
    return this.request('/health');
  }
};
