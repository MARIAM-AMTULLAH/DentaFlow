const express = require("express");
const router = express.Router();
const { poolPromise } = require("../config/db");

// GET /api/logs?search=&limit=
router.get("/", async (req, res) => {
    try {
        const limit = Math.min(Number(req.query.limit) || 200, 1000);
        const search = `%${req.query.search || ""}%`;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("search", search)
            .query(`
                SELECT TOP (${limit}) l.*, u.FullName AS UserName
                FROM dbo.ActivityLogs l
                LEFT JOIN dbo.Users u ON l.UserID = u.UserID
                ORDER BY l.CreatedAt DESC
            `);

        // Normalise column names (works even if a column contains spaces)
        const rows = result.recordset.map(r => {
            const o = {};
            for (const k of Object.keys(r)) o[k.replace(/\s+/g, "")] = r[k];
            return o;
        }).filter(r => {
            const s = (req.query.search || "").toLowerCase();
            if (!s) return true;
            return [r.Action, r.EntityName, r.Details, r.UserName]
                .some(v => v && String(v).toLowerCase().includes(s));
        });

        res.json(rows);
    } catch (error) {
        console.error("Logs error:", error);
        res.status(500).json({ message: "Unable to load activity logs." });
    }
});

module.exports = router;
