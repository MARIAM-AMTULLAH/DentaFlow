// tests/auth.test.js
// Login and token checks.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { db, start, stop, api, tokenFor } = require("./helpers/setup");

const PASSWORD = "Admin@12345";
const HASH = bcrypt.hashSync(PASSWORD, 4);

// A user row as SQL Server would return it from the login query
function userRow(overrides = {}) {
    return {
        UserID: 7, FullName: "Ayesha Khan", Email: "ayesha@dentaflow.com",
        PasswordHash: HASH, IsActive: true, RoleID: 2, RoleName: "Receptionist",
        ...overrides
    };
}

// Makes the fake DB return `user` for the login lookup
function loginLookupReturns(user) {
    db.respond = (text) => text.includes("FROM dbo.Users")
        ? { recordset: user ? [user] : [] }
        : { recordset: [], rowsAffected: [1] };
}

before(start);
after(stop);
beforeEach(() => db.reset());

describe("POST /api/auth/login", () => {
    test("AUTH-01 valid credentials return a token with the user's role", async () => {
        loginLookupReturns(userRow());

        const res = await api("POST", "/api/auth/login", {
            body: { Email: "ayesha@dentaflow.com", Password: PASSWORD }
        });

        assert.equal(res.status, 200);
        assert.equal(res.body.user.role, "Receptionist");
        const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
        assert.equal(decoded.id, 7);
        assert.equal(decoded.role, "Receptionist");
    });

    test("AUTH-02 successful login is written to the activity log", async () => {
        loginLookupReturns(userRow());

        await api("POST", "/api/auth/login", {
            body: { Email: "ayesha@dentaflow.com", Password: PASSWORD }
        });

        const logInsert = db.calls.find((c) => c.text.includes("INSERT INTO dbo.ActivityLogs"));
        assert.ok(logInsert, "expected an ActivityLogs insert");
        assert.equal(logInsert.inputs.Action, "Login");
        assert.equal(logInsert.inputs.UserID, 7);
    });

    test("AUTH-03 the response never contains the password hash", async () => {
        loginLookupReturns(userRow());

        const res = await api("POST", "/api/auth/login", {
            body: { Email: "ayesha@dentaflow.com", Password: PASSWORD }
        });

        assert.ok(!JSON.stringify(res.body).includes(HASH));
        assert.equal(res.body.user.PasswordHash, undefined);
    });

    test("AUTH-04 wrong password is rejected with 401", async () => {
        loginLookupReturns(userRow());

        const res = await api("POST", "/api/auth/login", {
            body: { Email: "ayesha@dentaflow.com", Password: "wrong-password" }
        });

        assert.equal(res.status, 401);
        assert.equal(res.body.message, "Invalid email or password.");
        assert.equal(res.body.token, undefined);
    });

    test("AUTH-05 unknown email gets the same 401 message (no user enumeration)", async () => {
        loginLookupReturns(null);

        const res = await api("POST", "/api/auth/login", {
            body: { Email: "nobody@dentaflow.com", Password: PASSWORD }
        });

        assert.equal(res.status, 401);
        assert.equal(res.body.message, "Invalid email or password.");
    });

    test("AUTH-06 deactivated account cannot log in (403)", async () => {
        loginLookupReturns(userRow({ IsActive: false }));

        const res = await api("POST", "/api/auth/login", {
            body: { Email: "ayesha@dentaflow.com", Password: PASSWORD }
        });

        assert.equal(res.status, 403);
        assert.equal(res.body.token, undefined);
    });

    test("AUTH-07 missing email or password returns 400 without querying the database", async () => {
        for (const body of [{}, { Email: "a@b.com" }, { Password: PASSWORD }, { Email: "   ", Password: PASSWORD }]) {
            const res = await api("POST", "/api/auth/login", { body });
            assert.equal(res.status, 400, `body ${JSON.stringify(body)}`);
        }
        assert.equal(db.calls.length, 0);
    });
});

describe("Token checks on protected routes", () => {
    test("AUTH-08 request without a token is rejected with 401", async () => {
        const res = await api("GET", "/api/patients");
        assert.equal(res.status, 401);
        assert.equal(db.calls.length, 0);
    });

    test("AUTH-09 tampered token is rejected with 401", async () => {
        const forged = jwt.sign({ id: 1, role: "Administrator" }, "not-the-real-secret");
        const res = await api("GET", "/api/users", { token: forged });
        assert.equal(res.status, 401);
    });

    test("AUTH-10 expired token is rejected with 401", async () => {
        const expired = jwt.sign(
            { id: 1, role: "Administrator", exp: Math.floor(Date.now() / 1000) - 60 },
            process.env.JWT_SECRET
        );
        const res = await api("GET", "/api/users", { token: expired });
        assert.equal(res.status, 401);
        assert.match(res.body.message, /expired/i);
    });

    test("AUTH-11 GET /api/auth/me needs a token", async () => {
        const without = await api("GET", "/api/auth/me");
        assert.equal(without.status, 401);

        const withToken = await api("GET", "/api/auth/me", { token: tokenFor("Dentist") });
        assert.notEqual(withToken.status, 401);
    });
});

describe("POST /api/auth/change-password", () => {
    test("AUTH-12 new password shorter than 8 characters is rejected", async () => {
        const res = await api("POST", "/api/auth/change-password", {
            token: tokenFor("Receptionist"),
            body: { CurrentPassword: PASSWORD, NewPassword: "short" }
        });
        assert.equal(res.status, 400);
        assert.match(res.body.message, /at least 8/);
    });

    test("AUTH-13 wrong current password does not update anything", async () => {
        db.respond = (text) => text.includes("SELECT PasswordHash")
            ? { recordset: [{ PasswordHash: HASH }] }
            : { recordset: [], rowsAffected: [1] };

        const res = await api("POST", "/api/auth/change-password", {
            token: tokenFor("Receptionist"),
            body: { CurrentPassword: "not-my-password", NewPassword: "NewPass@2026" }
        });

        assert.equal(res.status, 400);
        assert.ok(!db.calls.some((c) => c.text.includes("UPDATE dbo.Users")));
    });

    test("AUTH-14 new password is stored as a bcrypt hash, never as plain text", async () => {
        db.respond = (text) => text.includes("SELECT PasswordHash")
            ? { recordset: [{ PasswordHash: HASH }] }
            : { recordset: [], rowsAffected: [1] };

        const res = await api("POST", "/api/auth/change-password", {
            token: tokenFor("Receptionist"),
            body: { CurrentPassword: PASSWORD, NewPassword: "NewPass@2026" }
        });

        assert.equal(res.status, 200);
        const update = db.calls.find((c) => c.text.includes("UPDATE dbo.Users"));
        assert.ok(update, "expected the password to be updated");
        assert.notEqual(update.inputs.hash, "NewPass@2026");
        assert.ok(await bcrypt.compare("NewPass@2026", update.inputs.hash));
    });
});
