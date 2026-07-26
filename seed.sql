-- Seed data for Waste Worker Route Register

-- Workers
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-001', 'Rajesh Kumar', '9876543210', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-002', 'Suresh Babu', '9876543211', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-003', 'Kumarasamy M', '9876543212', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-004', 'Murugan S', '9876543213', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-005', 'Velu R', '9876543214', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-006', 'Anbu K', '9876543215', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-007', 'Senthil P', '9876543216', 1);
INSERT INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-008', 'Mani V', '9876543217', 0);

-- Routes
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-001', 'Main Market Route', 'Ward 1', 'Town Bus Stand', 'Central Market', 1);
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-002', 'Residential Block A', 'Ward 2', 'Park Road', 'Lake Street', 1);
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-003', 'Industrial Area', 'Ward 3', 'Factory Gate', 'Highway Junction', 1);
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-004', 'Hospital Zone', 'Ward 4', 'General Hospital', 'Health Colony', 1);
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-005', 'School District', 'Ward 5', 'Primary School', 'College Road', 1);
INSERT INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-006', 'Temple Town Route', 'Ward 6', 'Old Temple', 'New Bus Stop', 1);

-- Daily records
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-001', '2026-07-20', 1, 1, 'Present', 'Covered', 'Route completed on time');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-002', '2026-07-20', 2, 2, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-003', '2026-07-20', 3, 3, 'Absent', 'Not Covered', 'Worker did not report');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-004', '2026-07-20', 4, 4, 'Present', 'Partially Covered', 'Heavy rain, could not cover ward 4');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-005', '2026-07-20', 5, 5, 'Leave', 'Not Covered', 'Worker on approved leave');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-006', '2026-07-21', 1, 1, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-007', '2026-07-21', 2, 3, 'Present', 'Partially Covered', 'Road blockage near factory');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-008', '2026-07-21', 3, 2, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-009', '2026-07-21', 6, 6, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-010', '2026-07-22', 1, 1, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-011', '2026-07-22', 2, 2, 'Absent', 'Not Covered', 'Absent without notice');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-012', '2026-07-22', 4, 4, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-013', '2026-07-22', 5, 5, 'Leave', 'Not Covered', 'Casual leave');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-014', '2026-07-23', 1, 1, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-015', '2026-07-23', 2, 2, 'Present', 'Partially Covered', 'Vehicle breakdown mid-route');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-016', '2026-07-23', 3, 3, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-017', '2026-07-23', 4, 6, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-018', '2026-07-24', 1, 4, 'Present', 'Partially Covered', 'Flooding in lower ward');
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-019', '2026-07-24', 5, 5, 'Present', 'Covered', NULL);
INSERT INTO daily_records (client_id, record_date, worker_id, route_id, attendance_status, coverage_status, notes) VALUES ('client-020', '2026-07-24', 6, 6, 'Present', 'Covered', NULL);

-- Coverage history
INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (4, NULL, 'Partially Covered');
INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (7, NULL, 'Partially Covered');
INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (15, NULL, 'Partially Covered');
INSERT INTO coverage_history (daily_record_id, previous_status, new_status) VALUES (18, NULL, 'Partially Covered');

-- Complaints
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0001', 1, '2026-07-20', 'Garbage not collected from Main Market area today. Piles of waste near shops.', 'Open');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0002', 2, '2026-07-20', 'Overflowing dustbin near Lake Street not emptied for two days.', 'In Progress');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0003', 3, '2026-07-21', 'Industrial waste dumped on road near factory gate. Health hazard.', 'Open');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0004', 4, '2026-07-22', 'Medical waste mixed with general waste near hospital area.', 'Resolved');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0005', 5, '2026-07-22', 'Students complaining of smell near school. Waste not cleared.', 'Open');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0006', 2, '2026-07-23', 'Second complaint about Lake Street. No improvement since last report.', 'Open');
INSERT INTO complaints (complaint_code, route_id, complaint_date, description, complaint_status) VALUES ('CMP-2026-0007', 6, '2026-07-24', 'Temple area cleanliness issue. Tourists complaining.', 'In Progress');
