const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../config/db");

// GET all staff
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                StaffID,
                UserID,
                FullName,
                JobTitle,
                Phone,
                JoiningDate,
                IsActive
            FROM dbo.Staff
            ORDER BY StaffID DESC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Staff fetch error:", error);
        res.status(500).json({ message: error.message });
    }
});

// GET one staff member
router.get("/:id", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .query(`
                SELECT
                    StaffID,
                    UserID,
                    FullName,
                    JobTitle,
                    Phone,
                    JoiningDate,
                    IsActive
                FROM dbo.Staff
                WHERE StaffID = @id
            `);

        if (!result.recordset.length) {
            return res.status(404).json({ message: "Staff member not found." });
        }

        res.json(result.recordset[0]);
    } catch (error) {
        console.error("Staff details error:", error);
        res.status(500).json({ message: error.message });
    }
});

// ADD staff member
router.post("/", async (req, res) => {
    try {
        const { UserID, FullName, JobTitle, Phone, JoiningDate } = req.body;

        if (!FullName?.trim() || !JobTitle?.trim()) {
            return res.status(400).json({
                message: "Full name and job title are required."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("UserID", sql.Int, UserID || null)
            .input("FullName", sql.VarChar(150), FullName.trim())
            .input("JobTitle", sql.VarChar(100), JobTitle.trim())
            .input("Phone", sql.VarChar(30), Phone || null)
            .input("JoiningDate", sql.Date, JoiningDate || null)
            .query(`
                INSERT INTO dbo.Staff
                    (UserID, FullName, JobTitle, Phone, JoiningDate, IsActive)
                OUTPUT INSERTED.StaffID
                VALUES
                    (@UserID, @FullName, @JobTitle, @Phone, @JoiningDate, 1)
            `);

        res.status(201).json({
            message: "Staff member added successfully.",
            StaffID: result.recordset[0].StaffID
        });
    } catch (error) {
        console.error("Staff add error:", error);
        res.status(500).json({ message: error.message });
    }
});

// UPDATE staff member
router.put("/:id", async (req, res) => {
    try {
        const { UserID, FullName, JobTitle, Phone, JoiningDate } = req.body;

        if (!FullName?.trim() || !JobTitle?.trim()) {
            return res.status(400).json({
                message: "Full name and job title are required."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .input("UserID", sql.Int, UserID || null)
            .input("FullName", sql.VarChar(150), FullName.trim())
            .input("JobTitle", sql.VarChar(100), JobTitle.trim())
            .input("Phone", sql.VarChar(30), Phone || null)
            .input("JoiningDate", sql.Date, JoiningDate || null)
            .query(`
                UPDATE dbo.Staff
                SET
                    UserID = @UserID,
                    FullName = @FullName,
                    JobTitle = @JobTitle,
                    Phone = @Phone,
                    JoiningDate = @JoiningDate
                WHERE StaffID = @id
            `);

        if (!result.rowsAffected[0]) {
            return res.status(404).json({ message: "Staff member not found." });
        }

        res.json({ message: "Staff member updated successfully." });
    } catch (error) {
        console.error("Staff update error:", error);
        res.status(500).json({ message: error.message });
    }
});

// ACTIVATE / DEACTIVATE staff
router.patch("/:id/status", async (req, res) => {
    try {
        const { IsActive } = req.body;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .input("IsActive", sql.Bit, IsActive)
            .query(`
                UPDATE dbo.Staff
                SET IsActive = @IsActive
                WHERE StaffID = @id
            `);

        if (!result.rowsAffected[0]) {
            return res.status(404).json({ message: "Staff member not found." });
        }

        res.json({ message: "Staff status updated successfully." });
    } catch (error) {
        console.error("Staff status error:", error);
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;