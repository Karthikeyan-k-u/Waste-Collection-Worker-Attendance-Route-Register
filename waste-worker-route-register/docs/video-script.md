# Video Demonstration Script - Waste Worker Route Register

## Duration: 3 to 5 minutes

---

### 1. Student Introduction (15 seconds)

"Good morning/afternoon. My name is Karthikeyan K U, studying Computer Science and Engineering at Prince Dr. K. Vasudevan College of Engineering and Technology. This is my SIH 2026 Internal Practical Assessment project."

---

### 2. Problem Explanation (20 seconds)

"The problem is that sanitation workers are assigned to different waste collection routes, but their attendance and route coverage are recorded manually at the depot. Supervisors cannot identify which route was missed, which worker was responsible, or whether public complaints are related to missed route coverage. This application solves that problem."

---

### 3. Dashboard (30 seconds)

[Show the dashboard page at http://localhost:3000]

"This is the dashboard. At the top we have summary cards showing Total Records, Covered Routes, Partially Covered Routes, Not Covered Routes, Open Complaints, and the Coverage Rate. The coverage rate is calculated as Covered Records divided by Total Records multiplied by 100."

"Below that is the records table showing all daily records with worker name, route, attendance status, coverage status, and complaint count."

---

### 4. Search and Filters (20 seconds)

[Type in the search box]

"The search works in real time. As I type a worker name, employee code, route name, or ward name, the table filters immediately without any button click."

[Use the filter dropdowns]

"I can also filter by date, attendance status, coverage status, and route. The count shows 'Showing X of Y records'. Clear Filters resets everything."

---

### 5. New Attendance and Route Record (30 seconds)

[Click "New Record" in navigation]

"On the New Record page, I select the date, worker, route, attendance status, and coverage status. Notes are optional with a 250-character limit and a live character counter."

[Fill and submit the form]

"When I submit, the record is saved and a success message appears. The form resets automatically."

---

### 6. Validation (20 seconds)

[Submit empty form]

"If I try to submit without filling required fields, validation errors appear below each field. If I select 'Absent' attendance with 'Covered' coverage, the system rejects it because a worker who is absent cannot cover a route."

---

### 7. Record Detail (30 seconds)

[Click "View" on any record]

"On the Record Details page, I can see all information about the record including worker details, route details, coverage status, and the complaint count for that route. I can also see the route summary showing total records, covered days, and route coverage percentage."

---

### 8. Coverage History (15 seconds)

[Scroll to coverage history on detail page]

"The Coverage History section shows every time the coverage status was changed, with the previous status, new status, and timestamp. This creates an audit trail."

[Click "Update Coverage"]

"When I change the coverage status, a new history entry is created automatically."

---

### 9. Complaints (20 seconds)

[Click "Complaints" in navigation]

"The Complaints page allows me to register new complaints and manage existing ones. I can search complaints by code, route name, or description, and filter by route, status, and date. The status can be updated directly from the table."

---

### 10. Offline Pending Record (20 seconds)

[Open DevTools, set network to Offline]

"When I go offline, a yellow banner appears saying 'You are offline. New records will be saved as pending.' I can still create records. They are saved locally with a 'Pending' status using IndexedDB."

[Create a record while offline]

"This record is saved as pending."

---

### 11. Online Synchronization (15 seconds)

[Restore network]

"When the network returns, I can click 'Sync Now'. The pending records are sent to the server and their status changes to 'Synced'. If I click Sync Now again, no duplicate records are created because the system checks for existing client IDs."

---

### 12. ER Diagram (15 seconds)

[Show docs/er-diagram.md]

"The database has 5 tables: workers, routes, daily_records, complaints, and coverage_history. Workers and routes are normalized to avoid data redundancy. The daily_records table connects a worker with a route for a specific date. Coverage history tracks all status changes for accountability."

---

### 13. Conclusion (10 seconds)

"The application is fully functional with offline support, real-time search, proper validation, and synchronization. Thank you."

---

## Screenshots to Take

1. Dashboard with summary cards
2. Search and filter in action
3. New Record form
4. Validation error message
5. Record detail view
6. Coverage history table
7. Complaints page
8. Offline pending records (yellow banner)
9. Synced records after sync
10. ER diagram
