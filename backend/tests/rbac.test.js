// tests/rbac.test.js
// Role-based access control: each role can reach only what it should.
// The checks hit the real middleware in app.js, so a mistake in the route
// permissions makes these tests fail.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { db, start, stop, api, tokenFor } = require("./helpers/setup");

before(start);
after(stop);
beforeEach(() => db.reset());

const ADMIN = "Administrator";
const RECEPTION = "Receptionist";
const DENTIST = "Dentist";

// [role, method, url, expected status]
// 403 = blocked by the API, 200 = allowed (the fake DB returns empty lists)
const matrix = [
    // Dentist: read-only access to patients and treatments
    [DENTIST, "GET", "/api/patients", 200],
    [DENTIST, "GET", "/api/treatments", 200],
    [DENTIST, "POST", "/api/patients", 403],
    [DENTIST, "PUT", "/api/patients/1", 403],
    [DENTIST, "POST", "/api/treatments", 403],
    [DENTIST, "GET", "/api/payments", 403],
    [DENTIST, "GET", "/api/installments", 403],
    [DENTIST, "GET", "/api/expenses", 403],
    [DENTIST, "GET", "/api/users", 403],
    [DENTIST, "GET", "/api/reports/summary", 403],

    // Receptionist: front desk work, but no admin areas
    [RECEPTION, "GET", "/api/patients", 200],
    [RECEPTION, "GET", "/api/payments", 200],
    [RECEPTION, "GET", "/api/expenses", 200],
    [RECEPTION, "GET", "/api/users", 403],
    [RECEPTION, "POST", "/api/users", 403],
    [RECEPTION, "GET", "/api/staff", 403],
    [RECEPTION, "GET", "/api/reports/summary", 403],
    [RECEPTION, "GET", "/api/logs", 403],
    [RECEPTION, "DELETE", "/api/expenses/1", 403],
    [RECEPTION, "PATCH", "/api/payments/1/reverse", 403],

    // Administrator: everything
    [ADMIN, "GET", "/api/users", 200],
    [ADMIN, "GET", "/api/staff", 200],
    [ADMIN, "GET", "/api/logs", 200],
    [ADMIN, "GET", "/api/payments", 200],
];

describe("Role-based access control matrix", () => {
    for (const [role, method, url, expected] of matrix) {
        const verb = expected === 403 ? "is blocked from" : "can use";
        test(`RBAC ${role} ${verb} ${method} ${url}`, async () => {
            const res = await api(method, url, { token: tokenFor(role), body: method === "GET" ? undefined : {} });
            assert.equal(res.status, expected, JSON.stringify(res.body));

            // A blocked request must be stopped before it reaches the database
            if (expected === 403) {
                assert.equal(db.calls.length, 0, "blocked request should not query the database");
                assert.match(res.body.message, /Access denied/);
            }
        });
    }
});

describe("Unknown roles", () => {
    test("RBAC a token with an unknown role cannot read payments", async () => {
        const res = await api("GET", "/api/payments", { token: tokenFor("Guest") });
        assert.equal(res.status, 403);
    });
});
