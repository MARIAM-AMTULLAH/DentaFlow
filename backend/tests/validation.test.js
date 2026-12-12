// tests/validation.test.js
// Input validation and business rules. Invalid input must be rejected with
// 400 and must never reach the database.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { db, start, stop, api, tokenFor } = require("./helpers/setup");

before(start);
after(stop);
beforeEach(() => db.reset());

const admin = () => tokenFor("Administrator");
const reception = () => tokenFor("Receptionist");

// Sends the request and checks: 400, the expected message, and no DB query
async function expectRejected(method, url, body, messagePattern, token = reception()) {
    const res = await api(method, url, { token, body });
    assert.equal(res.status, 400, JSON.stringify(res.body));
    assert.match(res.body.message, messagePattern);
    assert.equal(db.calls.length, 0, "invalid input should not reach the database");
}

describe("Patients", () => {
    test("VAL-01 patient without a name is rejected", async () => {
        await expectRejected("POST", "/api/patients", { Phone: "03001234567" }, /full name is required/);
    });

    test("VAL-02 patient name made only of spaces is rejected", async () => {
        await expectRejected("POST", "/api/patients", { FullName: "    " }, /full name is required/);
    });

    test("VAL-03 patient name longer than 100 characters is rejected (boundary)", async () => {
        await expectRejected("POST", "/api/patients", { FullName: "A".repeat(101) }, /cannot exceed 100/);
    });

    test("VAL-04 patient name of exactly 100 characters is accepted (boundary)", async () => {
        db.respond = () => ({ recordset: [{ PatientID: 1, PatientCode: "PAT-000001" }], rowsAffected: [1] });
        const res = await api("POST", "/api/patients", { token: reception(), body: { FullName: "A".repeat(100) } });
        assert.notEqual(res.status, 400);
        assert.equal(db.calls[0].inputs.FullName, "A".repeat(100));
    });

    test("VAL-05 search without a term is rejected", async () => {
        await expectRejected("GET", "/api/patients/search?term=", undefined, /search term/);
    });
});

describe("Payments", () => {
    const valid = { TreatmentID: 1, RecordedByUserID: 1, Amount: 5000, PaymentMethod: "Cash" };

    test("VAL-06 payment with missing fields is rejected", async () => {
        await expectRejected("POST", "/api/payments", { Amount: 5000 }, /required/);
    });

    test("VAL-07 payment amount of zero is rejected", async () => {
        await expectRejected("POST", "/api/payments", { ...valid, Amount: 0 }, /greater than zero/);
    });

    test("VAL-08 negative payment amount is rejected", async () => {
        await expectRejected("POST", "/api/payments", { ...valid, Amount: -500 }, /greater than zero/);
    });

    test("VAL-09 non-numeric payment amount is rejected", async () => {
        await expectRejected("POST", "/api/payments", { ...valid, Amount: "abc" }, /greater than zero/);
    });

    test("VAL-10 invalid payment date is rejected", async () => {
        await expectRejected("POST", "/api/payments", { ...valid, PaymentDate: "not-a-date" }, /Invalid payment date/);
    });

    test("VAL-11 reversing a payment requires a reason", async () => {
        await expectRejected("PATCH", "/api/payments/1/reverse", { ReversalReason: "  " }, /reason is required/, admin());
    });

    test("VAL-12 reversal reason longer than 300 characters is rejected", async () => {
        await expectRejected("PATCH", "/api/payments/1/reverse", { ReversalReason: "x".repeat(301) }, /cannot exceed 300/, admin());
    });
});

describe("Expenses", () => {
    test("VAL-13 expense with a negative amount is rejected", async () => {
        await expectRejected("POST", "/api/expenses",
            { RecordedByUserID: 1, ExpenseTitle: "Electricity", Category: "Utilities", Amount: -10 },
            /valid expense details/);
    });

    test("VAL-14 expense without a title is rejected", async () => {
        await expectRejected("POST", "/api/expenses",
            { RecordedByUserID: 1, Category: "Utilities", Amount: 1000 },
            /valid expense details/);
    });
});

describe("Users (admin only)", () => {
    const valid = { FullName: "Dr Asha", Email: "asha@dentaflow.com", Password: "Secure@123", RoleID: 3 };

    test("VAL-15 user with an invalid email is rejected", async () => {
        await expectRejected("POST", "/api/users", { ...valid, Email: "asha-at-dentaflow" }, /valid email/, admin());
    });

    test("VAL-16 password shorter than 8 characters is rejected", async () => {
        await expectRejected("POST", "/api/users", { ...valid, Password: "1234567" }, /at least 8/, admin());
    });

    test("VAL-17 invalid role ID is rejected", async () => {
        await expectRejected("POST", "/api/users", { ...valid, RoleID: "abc" }, /Invalid role/, admin());
    });

    test("VAL-18 status change needs a true/false value", async () => {
        await expectRejected("PATCH", "/api/users/2/status", { isActive: "no" }, /true or false/, admin());
    });
});

describe("Business rules", () => {
    test("RULE-01 the last active Administrator cannot be deactivated", async () => {
        db.respond = (text) => {
            if (text.includes("SELECT UserID, RoleID, IsActive")) {
                return { recordset: [{ UserID: 1, RoleID: 1, IsActive: true }] };
            }
            if (text.includes("ActiveAdminCount")) {
                return { recordset: [{ ActiveAdminCount: 1 }] };
            }
            return { recordset: [], rowsAffected: [1] };
        };

        const res = await api("PATCH", "/api/users/1/status", { token: admin(), body: { isActive: false } });

        assert.equal(res.status, 400);
        assert.match(res.body.message, /last active Administrator/);
        assert.ok(!db.calls.some((c) => /UPDATE\s+dbo\.Users/i.test(c.text)), "no UPDATE should run");
    });

    test("RULE-02 an Administrator can be deactivated when another one is active", async () => {
        db.respond = (text) => {
            if (text.includes("SELECT UserID, RoleID, IsActive")) {
                return { recordset: [{ UserID: 2, RoleID: 1, IsActive: true }] };
            }
            if (text.includes("ActiveAdminCount")) {
                return { recordset: [{ ActiveAdminCount: 2 }] };
            }
            return { recordset: [], rowsAffected: [1] };
        };

        const res = await api("PATCH", "/api/users/2/status", { token: admin(), body: { isActive: false } });

        assert.equal(res.status, 200, JSON.stringify(res.body));
        assert.ok(db.calls.some((c) => /UPDATE\s+dbo\.Users/i.test(c.text)), "expected an UPDATE");
    });
});
