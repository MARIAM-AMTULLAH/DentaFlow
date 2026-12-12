const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../config/db");
const { authorize } = require("../middleware/auth");
const logActivity = require("../utils/logActivity");

// GET expenses
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                e.ExpenseID,
                e.RecordedByUserID,
                u.FullName AS RecordedBy,
                e.ExpenseTitle,
                e.Category,
                e.Amount,
                e.ExpenseDate,
                e.Description
            FROM dbo.Expenses e
            LEFT JOIN dbo.Users u
                ON e.RecordedByUserID = u.UserID
            ORDER BY e.ExpenseDate DESC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Expenses fetch error:", error);
        res.status(500).json({ message: error.message });
    }
});

// ADD expense
router.post("/", async (req, res) => {
    try {
        const {
            RecordedByUserID,
            ExpenseTitle,
            Category,
            Amount,
            ExpenseDate,
            Description
        } = req.body;

        if (!RecordedByUserID || !ExpenseTitle?.trim() ||
            !Category?.trim() || !Amount || Number(Amount) <= 0) {
            return res.status(400).json({
                message: "Please provide valid expense details."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("UserID", sql.Int, RecordedByUserID)
            .input("Title", sql.VarChar(150), ExpenseTitle.trim())
            .input("Category", sql.VarChar(100), Category.trim())
            .input("Amount", sql.Decimal(12, 2), Amount)
            .input("ExpenseDate", sql.Date, ExpenseDate || null)
            .input("Description", sql.VarChar(500), Description || null)
            .query(`
                INSERT INTO dbo.Expenses
                (
                    RecordedByUserID,
                    ExpenseTitle,
                    Category,
                    Amount,
                    ExpenseDate,
                    Description
                )
                OUTPUT INSERTED.ExpenseID
                VALUES
                (
                    @UserID,
                    @Title,
                    @Category,
                    @Amount,
                    COALESCE(@ExpenseDate, CAST(GETDATE() AS DATE)),
                    @Description
                )
            `);

        await logActivity(req.user?.id, "Expense Added", "Expenses",
            result.recordset[0].ExpenseID, `${ExpenseTitle.trim()} - Rs. ${Amount}`);

        res.status(201).json({
            message: "Expense added successfully.",
            ExpenseID: result.recordset[0].ExpenseID
        });
    } catch (error) {
        console.error("Expense add error:", error);
        res.status(500).json({ message: error.message });
    }
});

// GET one expense
router.get("/:id", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .query(`
                SELECT
                    e.ExpenseID,
                    e.RecordedByUserID,
                    u.FullName AS RecordedBy,
                    e.ExpenseTitle,
                    e.Category,
                    e.Amount,
                    e.ExpenseDate,
                    e.Description
                FROM dbo.Expenses e
                LEFT JOIN dbo.Users u
                    ON e.RecordedByUserID = u.UserID
                WHERE e.ExpenseID = @id
            `);

        if (!result.recordset.length) {
            return res.status(404).json({ message: "Expense not found." });
        }

        res.json(result.recordset[0]);
    } catch (error) {
        console.error("Expense details error:", error);
        res.status(500).json({ message: error.message });
    }
});

// UPDATE expense
router.put("/:id", async (req, res) => {
    try {
        const { ExpenseTitle, Category, Amount, ExpenseDate, Description } = req.body;

        if (!ExpenseTitle?.trim() || !Category?.trim() ||
            !Amount || Number(Amount) <= 0) {
            return res.status(400).json({
                message: "Please provide valid expense details."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .input("Title", sql.VarChar(150), ExpenseTitle.trim())
            .input("Category", sql.VarChar(100), Category.trim())
            .input("Amount", sql.Decimal(12, 2), Amount)
            .input("ExpenseDate", sql.Date, ExpenseDate || null)
            .input("Description", sql.VarChar(500), Description || null)
            .query(`
                UPDATE dbo.Expenses
                SET
                    ExpenseTitle = @Title,
                    Category = @Category,
                    Amount = @Amount,
                    ExpenseDate = COALESCE(@ExpenseDate, ExpenseDate),
                    Description = @Description
                WHERE ExpenseID = @id
            `);

        if (!result.rowsAffected[0]) {
            return res.status(404).json({ message: "Expense not found." });
        }

        await logActivity(req.user?.id, "Expense Updated", "Expenses",
            Number(req.params.id), `${ExpenseTitle.trim()} - Rs. ${Amount}`);

        res.json({ message: "Expense updated successfully." });
    } catch (error) {
        console.error("Expense update error:", error);
        res.status(500).json({ message: error.message });
    }
});

// DELETE expense (administrator only)
router.delete("/:id", authorize("Administrator"), async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, req.params.id)
            .query("DELETE FROM dbo.Expenses WHERE ExpenseID = @id");

        if (!result.rowsAffected[0]) {
            return res.status(404).json({ message: "Expense not found." });
        }

        await logActivity(req.user?.id, "Expense Deleted", "Expenses", Number(req.params.id), null);

        res.json({ message: "Expense deleted successfully." });
    } catch (error) {
        console.error("Expense delete error:", error);
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;