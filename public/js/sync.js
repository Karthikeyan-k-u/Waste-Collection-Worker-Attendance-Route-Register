/* ============================================
   sync.js - Offline synchronization logic
   ============================================ */

const SyncManager = {
  isSyncing: false,

  /* Generate a client_id with fallback */
  generateClientId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    /* Fallback UUID v4 generator */
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  /* Check if browser is online */
  isOnline() {
    return navigator.onLine;
  },

  /* Show network status banner */
  updateNetworkBanner() {
    const banner = document.getElementById('network-banner');
    if (!banner) return;

    if (this.isOnline()) {
      banner.className = 'network-banner online';
      banner.textContent = 'You are online.';
      setTimeout(() => { banner.className = 'network-banner'; }, 3000);
    } else {
      banner.className = 'network-banner offline';
      banner.textContent = 'You are offline. New records will be saved as pending.';
    }
  },

  /* Save record offline */
  async saveOffline(record) {
    record.sync_status = 'Pending';
    await WasteDB.savePendingRecord(record);
    return record;
  },

  /* Sync all pending records with server */
  async syncPendingRecords() {
    if (this.isSyncing) return { synced: 0, message: 'Sync already in progress' };
    if (!this.isOnline()) return { synced: 0, message: 'Cannot sync while offline' };

    this.isSyncing = true;
    let syncedCount = 0;
    let alreadyCount = 0;
    let errorCount = 0;

    try {
      const pending = await WasteDB.getPendingRecords();

      if (pending.length === 0) {
        this.isSyncing = false;
        return { synced: 0, already: 0, errors: 0, message: 'No pending records to sync' };
      }

      const result = await API.syncRecords(pending);

      if (result.success && result.data.results) {
        for (const r of result.data.results) {
          if (r.status === 'synced' || r.status === 'already_synced') {
            await WasteDB.removePendingRecord(r.client_id);
            if (r.status === 'synced') syncedCount++;
            else alreadyCount++;
          } else {
            errorCount++;
          }
        }
      }

      this.isSyncing = false;
      return {
        synced: syncedCount,
        already: alreadyCount,
        errors: errorCount,
        message: `Sync complete: ${syncedCount} synced, ${alreadyCount} already existed, ${errorCount} errors`
      };
    } catch (err) {
      this.isSyncing = false;
      return {
        synced: 0,
        already: 0,
        errors: 1,
        message: 'Sync failed: ' + (err.message || 'Unknown error')
      };
    }
  }
};
