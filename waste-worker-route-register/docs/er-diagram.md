# ER Diagram - Waste Worker Route Register

## Mermaid ER Diagram

```mermaid
erDiagram
    workers {
        INTEGER id PK
        TEXT employee_code UK
        TEXT worker_name
        TEXT phone_number
        INTEGER active_status
        DATETIME created_at
    }

    routes {
        INTEGER id PK
        TEXT route_code UK
        TEXT route_name
        TEXT ward_name
        TEXT start_point
        TEXT end_point
        INTEGER active_status
        DATETIME created_at
    }

    daily_records {
        INTEGER id PK
        TEXT client_id UK
        TEXT record_date
        INTEGER worker_id FK
        INTEGER route_id FK
        TEXT attendance_status
        TEXT coverage_status
        TEXT notes
        DATETIME created_at
        DATETIME updated_at
    }

    complaints {
        INTEGER id PK
        TEXT complaint_code UK
        INTEGER route_id FK
        TEXT complaint_date
        TEXT description
        TEXT complaint_status
        DATETIME created_at
        DATETIME updated_at
    }

    coverage_history {
        INTEGER id PK
        INTEGER daily_record_id FK
        TEXT previous_status
        TEXT new_status
        DATETIME changed_at
    }

    workers ||--o{ daily_records : "has many"
    routes ||--o{ daily_records : "has many"
    routes ||--o{ complaints : "receives many"
    daily_records ||--o{ coverage_history : "tracks changes"
```

## Relationships

| Relationship | Type | Description |
|---|---|---|
| workers → daily_records | One-to-Many | One worker can have many daily records |
| routes → daily_records | One-to-Many | One route can have many daily records |
| routes → complaints | One-to-Many | One route can have many complaints |
| daily_records → coverage_history | One-to-Many | One daily record can have many coverage history entries |

## Key Constraints

- `workers.employee_code` is UNIQUE
- `routes.route_code` is UNIQUE
- `daily_records.client_id` is UNIQUE
- `daily_records.(record_date, worker_id, route_id)` has a composite UNIQUE constraint
- `complaints.complaint_code` is UNIQUE
- `daily_records.worker_id` references `workers(id)`
- `daily_records.route_id` references `routes(id)`
- `complaints.route_id` references `routes(id)`
- `coverage_history.daily_record_id` references `daily_records(id)`
- CHECK constraints on `attendance_status` and `coverage_status` values

## Database Design Justification

Workers and routes are stored in separate tables to avoid repeating the same information in every daily record. This normalization reduces data redundancy and makes updates easier.

The `daily_records` table connects one worker with one route for a particular date, serving as the central junction for attendance and coverage tracking.

Complaints are connected to routes so the supervisor can compare missed coverage with public complaints, helping identify patterns in service gaps.

Coverage history is stored separately so previous coverage values are not lost when a status is changed. This audit trail is essential for accountability and reporting.
