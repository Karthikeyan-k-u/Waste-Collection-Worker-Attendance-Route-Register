const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

function getDbPath() {
  const dbDir = path.join(__dirname, '..', 'database');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbPath = process.env.DB_PATH || path.join(dbDir, 'waste-register.db');
  return path.resolve(dbPath);
}

let db;
let currentPath = null;

function getDb() {
  if (!db) {
    currentPath = getDbPath();
    db = new Database(currentPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
    currentPath = null;
  }
}

function getResolvedPath() {
  return currentPath || getDbPath();
}

module.exports = { getDb, closeDb, getResolvedPath, getDbPath };
