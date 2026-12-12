// tests/helpers/setup.js
// Starts the real Express app on a random port with a FAKE database,
// so API tests run anywhere (no SQL Server needed) and stay fast.
//
// How the fake works: before the app is loaded, we put our own module into
// Node's require cache under the path of config/db.js. Every route that does
// `require("../config/db")` then receives this fake pool instead of SQL Server.
const path = require("node:path");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

// ---- Fake `mssql` -------------------------------------------------------
// sql.VarChar(100), sql.Int, sql.Date ... just return a label; the routes
// only pass them to .input(), which the fake ignores.
const sql = new Proxy({}, {
    get: (target, type) => {
        const fn = (...args) => ({ type, args });
        fn.type = type;
        return fn;
    }
});

const db = {
    calls: [],                       // every query the API ran: { text, inputs }
    // Decides what each query returns. Tests replace this as needed.
    respond: () => ({ recordset: [], rowsAffected: [0] }),
    reset() {
        this.calls = [];
        this.respond = () => ({ recordset: [], rowsAffected: [0] });
    }
};

const pool = {
    request() {
        const inputs = {};
        return {
            input(name, type, value) {
                inputs[name] = value;
                return this;
            },
            async query(text) {
                db.calls.push({ text, inputs });
                return db.respond(text, inputs);
            }
        };
    }
};

const dbPath = path.join(__dirname, "..", "..", "config", "db.js");
require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: { sql, poolPromise: Promise.resolve(pool) }
};

const app = require("../../app");

// ---- Test server ---------------------------------------------------------
let server;
let baseUrl;

async function start() {
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
}

async function stop() {
    await new Promise((resolve) => server.close(resolve));
}

// Sends a request and returns { status, body }.
async function api(method, url, { token, body } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(baseUrl + url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });

    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, body: json };
}

// Creates a valid login token for a role, like the real login route does.
function tokenFor(role, extra = {}) {
    return jwt.sign(
        { id: 1, name: `Test ${role}`, email: `${role.toLowerCase()}@test.com`, role, ...extra },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );
}

module.exports = { db, start, stop, api, tokenFor };
