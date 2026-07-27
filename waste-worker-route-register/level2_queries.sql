-- ============================================
-- SIH 2026 - Level 2 Spot Change Assessment
-- Project: Waste Collection Worker Attendance
-- and Route Register
-- ============================================


-- Change 1:
-- Count workers based on their active status
-- and sort from highest count to lowest count.

SELECT
    CASE
        WHEN active_status = 1 THEN 'Active'
        ELSE 'Inactive'
    END AS worker_status,
    COUNT(*) AS total_workers
FROM workers
GROUP BY active_status
ORDER BY total_workers DESC;


-- Change 2:
-- Find workers who have no matching daily record.

SELECT
    w.id,
    w.employee_code,
    w.worker_name,
    w.phone_number,
    CASE
        WHEN w.active_status = 1 THEN 'Active'
        ELSE 'Inactive'
    END AS worker_status
FROM workers AS w
LEFT JOIN daily_records AS dr
    ON dr.worker_id = w.id
WHERE dr.id IS NULL
ORDER BY w.employee_code;