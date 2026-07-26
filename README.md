# Waste Collection Worker Attendance and Route Register

Sanitation workers are assigned to different waste collection routes, but their attendance and route coverage are recorded manually at the depot, making it difficult to identify missed routes, responsible workers, and complaint-related coverage gaps.

This web application records worker attendance, tracks daily route coverage, connects complaints to routes, and provides coverage summaries with offline support and synchronization.

## Project Objective

Build a web application that records worker attendance, records daily route coverage, shows routes that were covered or missed, connects complaints to routes, provides useful route coverage summaries, works temporarily without internet, and synchronizes offline records after the network returns.

## Main Features

- Dashboard with summary cards and coverage rate
- Real-time search and multi-filter support
- Worker attendance and route coverage recording
- Record detail view with coverage history
- Complaint registration and management
- Offline record capture using IndexedDB
- Automatic synchronization when online
- Service Worker for offline page caching
- Mobile responsive design

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript, Fetch API, IndexedDB, Service Worker |
| Backend | Node.js, Express.js |
| Database | SQLite (better-sqlite3) |
| Testing | Node.js built-in test runner, Supertest |

## Folder Structure

```
waste-worker-route-register/
├── public/
│   ├── index.html          (Dashboard)
│   ├── new-record.html     (New Record Form)
│   ├── record-details.html (Record Detail View)
│   ├── complaints.html     (Complaint Management)
│   ├── css/
│   │   ├── style.css       (Main styles + CSS variables)
│   │   ├── dashboard.css   (Dashboard-specific styles)
│   │   ├── forms.css       (Form styles)
│   │   └── responsive.css  (Mobile responsive)
│   ├── js/
│   │   ├── app.js          (Global utilities, toasts, navigation)
│   │   ├── api.js          (API communication layer)
│   │   ├── dashboard.js    (Dashboard logic)
│   │   ├── new-record.js   (New record form logic)
│   │   ├── record-details.js (Detail view logic)
│   │   ├── complaints.js   (Complaints page logic)
│   │   ├── indexed-db.js   (IndexedDB offline storage)
│   │   ├── sync.js         (Offline synchronization)
│   │   └── validation.js   (Form validation)
│   ├── service-worker.js
│   └── manifest.json
├── server/
│   ├── server.js           (Express server)
│   ├── database.js         (SQLite connection)
│   ├── initialize-database.js (Schema creation)
│   ├── seed-data.js        (Sample data)
│   ├── routes/
│   │   ├── worker-routes.js
│   │   ├── route-routes.js
│   │   ├── record-routes.js
│   │   ├── complaint-routes.js
│   │   └── dashboard-routes.js
│   ├── middleware/
│   │   └── error-handler.js
│   └── tests/
│       └── api.test.js
├── database/
├── docs/
│   ├── er-diagram.md
│   ├── test-results.md
│   └── video-script.md
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Software Requirements

- Node.js 18 or higher
- npm 9 or higher
- A modern web browser (Chrome, Firefox, Edge)

## Installation Steps

```bash
git clone <repository-url>
cd waste-worker-route-register
npm install
npm run setup
npm start
```

Open: http://localhost:3000

## npm Scripts

| Command | Description |
|---|---|
| `npm install` | Install all dependencies |
| `npm run setup` | Initialize database and insert sample data |
| `npm start` | Start the server on port 3000 |
| `npm test` | Run automated API tests |

## Database Schema

### workers
| Field | Type | Constraint |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| employee_code | TEXT | UNIQUE NOT NULL |
| worker_name | TEXT | NOT NULL |
| phone_number | TEXT | |
| active_status | INTEGER | DEFAULT 1 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

### routes
| Field | Type | Constraint |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| route_code | TEXT | UNIQUE NOT NULL |
| route_name | TEXT | NOT NULL |
| ward_name | TEXT | NOT NULL |
| start_point | TEXT | |
| end_point | TEXT | |
| active_status | INTEGER | DEFAULT 1 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

### daily_records
| Field | Type | Constraint |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| client_id | TEXT | UNIQUE NOT NULL |
| record_date | TEXT | NOT NULL |
| worker_id | INTEGER | FK → workers(id) |
| route_id | INTEGER | FK → routes(id) |
| attendance_status | TEXT | CHECK (Present, Absent, Leave) |
| coverage_status | TEXT | CHECK (Covered, Partially Covered, Not Covered) |
| notes | TEXT | |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

UNIQUE(record_date, worker_id, route_id)

### complaints
| Field | Type | Constraint |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| complaint_code | TEXT | UNIQUE NOT NULL |
| route_id | INTEGER | FK → routes(id) |
| complaint_date | TEXT | NOT NULL |
| description | TEXT | NOT NULL |
| complaint_status | TEXT | CHECK (Open, In Progress, Resolved) |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

### coverage_history
| Field | Type | Constraint |
|---|---|---|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT |
| daily_record_id | INTEGER | FK → daily_records(id) |
| previous_status | TEXT | |
| new_status | TEXT | NOT NULL |
| changed_at | DATETIME | DEFAULT CURRENT_TIMESTAMP |

## ER Diagram

See [docs/er-diagram.md](docs/er-diagram.md)

```mermaid
erDiagram
    workers ||--o{ daily_records : "has many"
    routes ||--o{ daily_records : "has many"
    routes ||--o{ complaints : "receives many"
    daily_records ||--o{ coverage_history : "tracks changes"
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Health check |
| GET | /api/workers | List all workers |
| GET | /api/routes | List all routes |
| GET | /api/records | List records (supports search/filter) |
| GET | /api/records/:id | Get single record |
| POST | /api/records | Create new record |
| POST | /api/records/sync | Sync offline records |
| PUT | /api/records/:id/coverage | Update coverage status |
| GET | /api/records/:id/history | Get coverage history |
| GET | /api/complaints | List complaints (supports search/filter) |
| POST | /api/complaints | Create complaint |
| PUT | /api/complaints/:id/status | Update complaint status |
| GET | /api/dashboard/summary | Dashboard summary stats |
| GET | /api/routes/:id/summary | Route coverage summary |

## Form Fields

### New Daily Record
- **Record Date**: Required, defaults to today, future dates not allowed
- **Worker**: Required, dropdown with name and employee code
- **Route**: Required, dropdown with name, code, and ward
- **Attendance Status**: Required (Present, Absent, Leave)
- **Coverage Status**: Required (Covered, Partially Covered, Not Covered)
- **Notes**: Optional, max 250 characters

### New Complaint
- **Route**: Required, dropdown
- **Complaint Date**: Required, future dates not allowed
- **Description**: Required, 5-300 characters
- **Status**: Optional (Open, In Progress, Resolved)

## Validation Rules

1. All required fields must be filled
2. Future dates are not allowed
3. Duplicate records for same date, worker, and route are rejected
4. Notes must not exceed 250 characters
5. If attendance is Absent or Leave, coverage cannot be Covered
6. Complaint description must be between 5 and 300 characters
7. Valid status values enforced via CHECK constraints
8. Foreign key constraints enforced

## Coverage Rate Formula

```
Coverage Rate = (Covered Records / Total Route Records) x 100
```

## Route Summary Calculations

- Total Records = All records for a route
- Covered Days = Records where coverage_status = 'Covered'
- Partially Covered Days = Records where coverage_status = 'Partially Covered'
- Not Covered Days = Records where coverage_status = 'Not Covered'
- Route Coverage Rate = (Covered Days / Total Records) x 100

## Offline Functionality

1. IndexedDB stores cached workers, routes, and pending records
2. When offline, records are saved locally with Pending status
3. Network status banner shows online/offline state
4. When online returns, pending records sync automatically
5. Service Worker caches static assets for offline page access

## Synchronization Process

1. Read pending records from IndexedDB
2. Send to POST /api/records/sync
3. Server checks client_id uniqueness
4. New records are inserted; duplicates return existing record
5. Successfully synced records are removed from IndexedDB
6. Dashboard refreshes with updated statuses

## Duplicate Prevention

- `daily_records.client_id` has a UNIQUE constraint
- `daily_records.(record_date, worker_id, route_id)` has a composite UNIQUE constraint
- Sync endpoint checks client_id before insert
- Returns existing record if client_id already exists

## Testing Procedure

```bash
npm test
```

See [docs/test-results.md](docs/test-results.md) for detailed test results.

## Screenshots

Take screenshots of:
1. Dashboard
2. Search and filters
3. New Record form
4. Validation message
5. Record details
6. Coverage history
7. Complaints
8. Offline pending records
9. Synced records
10. ER diagram

Place screenshots in `docs/screenshots/`.

## Demonstration Video

See [docs/video-script.md](docs/video-script.md) for a complete 3-5 minute demonstration script.

## Known Limitations

- No user authentication or login system
- No data export to PDF or Excel
- No real-time multi-user collaboration
- Service Worker requires initial online load
- SQLite is single-user (not suitable for high-concurrency production)

## Future Improvements

- Add user authentication and role-based access
- Implement push notifications for missed routes
- Add data export functionality
- Support multi-user concurrent access with PostgreSQL
- Add GPS tracking for route coverage verification
- Implement dashboard charts and graphs

## Author

**Name:** Karthikeyan K U
**Department:** Computer Science and Engineering
**Institution:** Prince Dr. K. Vasudevan College of Engineering and Technology
**Assessment:** SIH 2026 Internal Practical Assessment
