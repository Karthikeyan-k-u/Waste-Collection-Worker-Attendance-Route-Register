CREATE TABLE IF NOT EXISTS workers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_code TEXT UNIQUE NOT NULL,
  worker_name TEXT NOT NULL,
  phone_number TEXT,
  active_status INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS routes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  route_code TEXT UNIQUE NOT NULL,
  route_name TEXT NOT NULL,
  ward_name TEXT NOT NULL,
  start_point TEXT,
  end_point TEXT,
  active_status INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS daily_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id TEXT UNIQUE NOT NULL,
  record_date TEXT NOT NULL,
  worker_id INTEGER NOT NULL,
  route_id INTEGER NOT NULL,
  attendance_status TEXT NOT NULL
    CHECK(attendance_status IN ('Present', 'Absent', 'Leave')),
  coverage_status TEXT NOT NULL
    CHECK(coverage_status IN ('Covered', 'Partially Covered', 'Not Covered')),
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(record_date, worker_id, route_id),
  FOREIGN KEY (worker_id) REFERENCES workers(id),
  FOREIGN KEY (route_id) REFERENCES routes(id)
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_code TEXT UNIQUE NOT NULL,
  route_id INTEGER NOT NULL,
  complaint_date TEXT NOT NULL,
  description TEXT NOT NULL,
  complaint_status TEXT NOT NULL DEFAULT 'Open'
    CHECK(complaint_status IN ('Open', 'In Progress', 'Resolved')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (route_id) REFERENCES routes(id)
);

CREATE TABLE IF NOT EXISTS coverage_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  daily_record_id INTEGER NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (daily_record_id) REFERENCES daily_records(id)
);

CREATE INDEX IF NOT EXISTS idx_daily_records_date ON daily_records(record_date);
CREATE INDEX IF NOT EXISTS idx_daily_records_worker ON daily_records(worker_id);
CREATE INDEX IF NOT EXISTS idx_daily_records_route ON daily_records(route_id);
CREATE INDEX IF NOT EXISTS idx_daily_records_coverage ON daily_records(coverage_status);
CREATE INDEX IF NOT EXISTS idx_complaints_route ON complaints(route_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(complaint_status);
CREATE INDEX IF NOT EXISTS idx_coverage_history_record ON coverage_history(daily_record_id);
