import { describe, it, expect, beforeAll } from "vitest";
import { env } from "cloudflare:workers";
import worker from "../src/index.js";

const BASE_URL = "https://test.example.com";

async function fetchApi(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const request = new Request(url, options);
  return worker.fetch(request, env);
}

async function postJson(path, body) {
  return fetchApi(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

async function putJson(path, body) {
  return fetchApi(path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

async function seedTestData() {
  await env.DB.exec(`INSERT OR IGNORE INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-001', 'Test Worker 1', '1234567890', 1)`);
  await env.DB.exec(`INSERT OR IGNORE INTO workers (employee_code, worker_name, phone_number, active_status) VALUES ('EMP-002', 'Test Worker 2', '1234567891', 1)`);

  await env.DB.exec(`INSERT OR IGNORE INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-001', 'Route Alpha', 'Ward 1', 'Point A', 'Point B', 1)`);
  await env.DB.exec(`INSERT OR IGNORE INTO routes (route_code, route_name, ward_name, start_point, end_point, active_status) VALUES ('RT-002', 'Route Beta', 'Ward 2', 'Point C', 'Point D', 1)`);
}

beforeAll(async () => {
  await seedTestData();
});

describe("API Health", () => {
  it("GET /api/health returns healthy status", async () => {
    const res = await fetchApi("/api/health");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.message).toBe("Server is running");
    expect(data.data.status).toBe("healthy");
    expect(data.data.timestamp).toBeDefined();
  });
});

describe("Workers API", () => {
  it("GET /api/workers returns all workers", async () => {
    const res = await fetchApi("/api/workers");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toBeInstanceOf(Array);
    expect(data.data.length).toBe(2);
    expect(data.data[0].employee_code).toBe("EMP-001");
    expect(data.data[0].worker_name).toBe("Test Worker 1");
  });
});

describe("Routes API", () => {
  it("GET /api/routes returns all routes", async () => {
    const res = await fetchApi("/api/routes");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toBeInstanceOf(Array);
    expect(data.data.length).toBe(2);
    expect(data.data[0].route_code).toBe("RT-001");
  });
});

describe("Records API", () => {
  it("GET /api/records returns records list", async () => {
    const res = await fetchApi("/api/records");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.records).toBeInstanceOf(Array);
    expect(data.data.total).toBeDefined();
  });

  it("POST /api/records creates a valid record", async () => {
    const record = {
      client_id: "test-uuid-001",
      record_date: "2026-07-20",
      worker_id: 1,
      route_id: 1,
      attendance_status: "Present",
      coverage_status: "Covered",
      notes: "Test record"
    };

    const res = await postJson("/api/records", record);
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.worker_id).toBe(1);
    expect(data.data.route_id).toBe(1);
    expect(data.data.attendance_status).toBe("Present");
    expect(data.data.coverage_status).toBe("Covered");
    expect(data.data.notes).toBe("Test record");
  });

  it("POST /api/records rejects missing required fields", async () => {
    const record = {
      client_id: "test-uuid-missing"
    };

    const res = await postJson("/api/records", record);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe("Missing required fields");
    expect(data.errors.length).toBeGreaterThan(0);
  });

  it("POST /api/records rejects invalid attendance status", async () => {
    const record = {
      client_id: "test-uuid-invalid-att",
      record_date: "2026-07-21",
      worker_id: 1,
      route_id: 1,
      attendance_status: "InvalidStatus",
      coverage_status: "Covered"
    };

    const res = await postJson("/api/records", record);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe("Invalid attendance status");
  });

  it("POST /api/records rejects invalid coverage status", async () => {
    const record = {
      client_id: "test-uuid-invalid-cov",
      record_date: "2026-07-22",
      worker_id: 1,
      route_id: 1,
      attendance_status: "Present",
      coverage_status: "InvalidCoverage"
    };

    const res = await postJson("/api/records", record);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.message).toBe("Invalid coverage status");
  });

  it("POST /api/records prevents duplicate date+worker+route", async () => {
    const record = {
      client_id: "test-uuid-dup-001",
      record_date: "2026-07-23",
      worker_id: 1,
      route_id: 1,
      attendance_status: "Present",
      coverage_status: "Covered"
    };

    const res1 = await postJson("/api/records", record);
    expect(res1.status).toBe(201);

    const record2 = {
      ...record,
      client_id: "test-uuid-dup-002"
    };
    const res2 = await postJson("/api/records", record2);
    const data2 = await res2.json();

    expect(res2.status).toBe(409);
    expect(data2.success).toBe(false);
    expect(data2.message).toBe("Duplicate record");
  });

  it("POST /api/records prevents duplicate client_id sync", async () => {
    const record = {
      client_id: "test-uuid-sync-001",
      record_date: "2026-07-24",
      worker_id: 1,
      route_id: 1,
      attendance_status: "Present",
      coverage_status: "Covered"
    };

    const res1 = await postJson("/api/records", record);
    expect(res1.status).toBe(201);

    const res2 = await postJson("/api/records", record);
    const data2 = await res2.json();

    expect(res2.status).toBe(200);
    expect(data2.success).toBe(true);
    expect(data2.message).toBe("Record was already synchronized");
  });

  it("PUT /api/records/:id/coverage updates coverage status", async () => {
    const createRes = await postJson("/api/records", {
      client_id: "test-uuid-coverage-001",
      record_date: "2026-07-25",
      worker_id: 2,
      route_id: 2,
      attendance_status: "Present",
      coverage_status: "Not Covered"
    });
    const created = await createRes.json();
    const recordId = created.data.id;

    const res = await putJson(`/api/records/${recordId}/coverage`, {
      coverage_status: "Partially Covered"
    });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.coverage_status).toBe("Partially Covered");
  });

  it("GET /api/records/:id/history returns coverage history", async () => {
    const createRes = await postJson("/api/records", {
      client_id: "test-uuid-history-001",
      record_date: "2026-07-26",
      worker_id: 2,
      route_id: 2,
      attendance_status: "Present",
      coverage_status: "Covered"
    });
    const created = await createRes.json();
    const recordId = created.data.id;

    const res = await fetchApi(`/api/records/${recordId}/history`);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toBeInstanceOf(Array);
    expect(data.data.length).toBe(1);
    expect(data.data[0].new_status).toBe("Covered");
  });

  it("GET /api/records/:id returns 404 for missing record", async () => {
    const res = await fetchApi("/api/records/99999");
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.message).toBe("Record not found");
  });
});

describe("Dashboard API", () => {
  it("GET /api/dashboard/summary returns summary data", async () => {
    const res = await fetchApi("/api/dashboard/summary");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toBeDefined();
    expect(typeof data.data.totalRecords).toBe("number");
    expect(typeof data.data.covered).toBe("number");
    expect(typeof data.data.coverageRate).toBe("number");
  });
});

describe("Complaints API", () => {
  it("GET /api/complaints returns complaints list", async () => {
    const res = await fetchApi("/api/complaints");
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toBeInstanceOf(Array);
  });

  it("POST /api/complaints creates a valid complaint", async () => {
    const complaint = {
      route_id: 1,
      complaint_date: "2026-07-20",
      description: "Test complaint description for testing purposes",
      complaint_status: "Open"
    };

    const res = await postJson("/api/complaints", complaint);
    const data = await res.json();

    expect(res.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.complaint_code).toMatch(/^CMP-\d{4}-\d{4}$/);
    expect(data.data.route_id).toBe(1);
    expect(data.data.complaint_status).toBe("Open");
  });

  it("POST /api/complaints rejects missing required fields", async () => {
    const complaint = {
      route_id: 1
    };

    const res = await postJson("/api/complaints", complaint);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.errors.length).toBeGreaterThan(0);
  });

  it("PUT /api/complaints/:id/status updates complaint status", async () => {
    const createRes = await postJson("/api/complaints", {
      route_id: 1,
      complaint_date: "2026-07-21",
      description: "Complaint to be updated with status change",
      complaint_status: "Open"
    });
    const created = await createRes.json();
    const complaintId = created.data.id;

    const res = await putJson(`/api/complaints/${complaintId}/status`, {
      complaint_status: "Resolved"
    });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.complaint_status).toBe("Resolved");
  });
});

describe("JSON Response Format", () => {
  it("success responses have consistent format", async () => {
    const res = await fetchApi("/api/health");
    const data = await res.json();

    expect(data).toHaveProperty("success");
    expect(data).toHaveProperty("message");
    expect(data.success).toBe(true);
  });

  it("error responses have consistent format", async () => {
    const res = await fetchApi("/api/records/99999");
    const data = await res.json();

    expect(data).toHaveProperty("success");
    expect(data).toHaveProperty("message");
    expect(data).toHaveProperty("errors");
    expect(data.success).toBe(false);
    expect(Array.isArray(data.errors)).toBe(true);
  });

  it("404 for unknown API endpoints", async () => {
    const res = await fetchApi("/api/nonexistent");
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.success).toBe(false);
    expect(data.message).toBe("API endpoint not found");
  });
});
