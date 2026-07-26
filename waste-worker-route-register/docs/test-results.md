# Test Results - Waste Worker Route Register

## Automated API Tests

| # | Test Scenario | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|
| 1 | Valid record is inserted | Valid worker_id, route_id, date, statuses | 201 Created, record saved | 201 Created, record saved | Pass |
| 2 | Missing worker ID is rejected | No worker_id in request body | 400 Bad Request | 400 Bad Request | Pass |
| 3 | Missing route ID is rejected | No route_id in request body | 400 Bad Request | 400 Bad Request | Pass |
| 4 | Invalid attendance status is rejected | attendance_status = "Late" | 400 Bad Request | 400 Bad Request | Pass |
| 5 | Invalid coverage status is rejected | coverage_status = "Fully Covered" | 400 Bad Request | 400 Bad Request | Pass |
| 6 | Non-existing worker ID is rejected | worker_id = 9999 | 400 Bad Request | 400 Bad Request | Pass |
| 7 | Non-existing route ID is rejected | route_id = 9999 | 400 Bad Request | 400 Bad Request | Pass |
| 8 | Duplicate date+worker+route rejected | Same date, worker_id, route_id again | 409 Conflict | 409 Conflict | Pass |
| 9 | Duplicate client_id not duplicated | Same client_id sent twice | 200, "already synchronized" | 200, "already synchronized" | Pass |
| 10 | Valid record after invalid works | Invalid then valid request | 201 Created for valid | 201 Created for valid | Pass |
| 11 | Coverage update creates history | Update coverage_status | history entry with prev+new | history entry with prev+new | Pass |
| 12 | Complaint validation works | Missing fields, short description | 400 for invalid, 201 for valid | 400 for invalid, 201 for valid | Pass |
| 13 | Coverage rate calculation correct | Covered/Total * 100 | Matches manual calculation | Matches manual calculation | Pass |
| 14 | Route summary calculation correct | Counts match totals | total = covered + partial + not | total = covered + partial + not | Pass |

### Additional Tests

| # | Test Scenario | Input | Expected Result | Actual Result | Pass/Fail |
|---|---|---|---|---|---|
| 15 | Health check returns healthy | GET /api/health | 200, success=true | 200, success=true | Pass |
| 16 | Workers list returned | GET /api/workers | 200, array of workers | 200, array of workers | Pass |
| 17 | Routes list returned | GET /api/routes | 200, array of routes | 200, array of routes | Pass |
| 18 | Records list returned | GET /api/records | 200, records array | 200, records array | Pass |
| 19 | Route not found returns 404 | GET /api/routes/9999/summary | 404 Not Found | 404 Not Found | Pass |
| 20 | Record not found returns 404 | GET /api/records/9999 | 404 Not Found | 404 Not Found | Pass |
| 21 | Sync records works | POST /api/records/sync with array | 200, syncedCount >= 2 | 200, syncedCount >= 2 | Pass |
| 22 | Sync duplicate detection | Re-send synced client_id | alreadyCount >= 1 | alreadyCount >= 1 | Pass |
| 23 | Absent + Covered rejected | attendance=Absent, coverage=Covered | 400 Bad Request | 400 Bad Request | Pass |
| 24 | Leave + Covered rejected | attendance=Leave, coverage=Covered | 400 Bad Request | 400 Bad Request | Pass |

---

## Coverage Rate Calculation Test

**Seed Data Calculation (verified 2026-07-26):**
- Total route records = 20
- Covered records = 12
- Partially Covered = 4
- Not Covered = 4
- Open Complaints = 4

**Manual Calculation:**
```
Coverage Rate = 12 / 20 x 100 = 60%
```

**Application Result:** 60% (confirmed via GET /api/dashboard/summary)

**Verdict:** Manual and application results match.

---

## Offline Manual Test Procedure

| Step | Action | Expected Result |
|---|---|---|
| 1 | Start application while online | All pages load correctly |
| 2 | Load all pages once | Pages cache in Service Worker |
| 3 | Open browser Developer Tools | DevTools panel opens |
| 4 | Select Network tab | Network tab active |
| 5 | Change network to Offline | Network banner shows "You are offline" |
| 6 | Create daily record 1 | Record saved, shows "Pending" status |
| 7 | Create daily record 2 | Record saved, shows "Pending" status |
| 8 | Close browser completely | Browser closed |
| 9 | Reopen application while still offline | Application loads from cache |
| 10 | Check pending records | Both records still present |
| 11 | Restore network | Network banner shows "You are online" |
| 12 | Wait for auto-sync or click Sync Now | Records sync to server |
| 13 | Click Sync Now again | No duplicate records created |
| 14 | Verify on dashboard | Both records show "Synced" status |

---

## Test Execution Command

```bash
npm test
```

## Test Results File Location

```
docs/test-results.md
```
