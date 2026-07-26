/* ============================================
   indexed-db.js - IndexedDB for offline storage
   ============================================ */

const WasteDB = {
  dbName: 'WasteRouteRegisterDB',
  version: 1,
  db: null,

  /* Open database and create object stores if needed */
  async open() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains('workers')) {
          db.createObjectStore('workers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('routes')) {
          db.createObjectStore('routes', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('records')) {
          db.createObjectStore('records', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('pendingRecords')) {
          db.createObjectStore('pendingRecords', { keyPath: 'client_id' });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        reject(new Error('Failed to open IndexedDB: ' + event.target.error));
      };
    });
  },

  /* Generic put operation */
  async put(storeName, data) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.put(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Failed to put data into ' + storeName));
    });
  },

  /* Generic get all operation */
  async getAll(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Failed to get data from ' + storeName));
    });
  },

  /* Generic get by key */
  async get(storeName, key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Failed to get data from ' + storeName));
    });
  },

  /* Generic delete operation */
  async delete(storeName, key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to delete from ' + storeName));
    });
  },

  /* Clear a store */
  async clear(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to clear ' + storeName));
    });
  },

  /* Save a pending offline record */
  async savePendingRecord(record) {
    await this.put('pendingRecords', record);
  },

  /* Get all pending records */
  async getPendingRecords() {
    return this.getAll('pendingRecords');
  },

  /* Remove a pending record after successful sync */
  async removePendingRecord(clientId) {
    await this.delete('pendingRecords', clientId);
  },

  /* Cache workers for offline use */
  async cacheWorkers(workers) {
    for (const worker of workers) {
      await this.put('workers', worker);
    }
  },

  /* Cache routes for offline use */
  async cacheRoutes(routes) {
    for (const route of routes) {
      await this.put('routes', route);
    }
  },

  /* Get cached workers */
  async getCachedWorkers() {
    return this.getAll('workers');
  },

  /* Get cached routes */
  async getCachedRoutes() {
    return this.getAll('routes');
  }
};
