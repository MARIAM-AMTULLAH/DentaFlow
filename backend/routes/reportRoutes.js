const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../config/db");

// Reusable: paid amount per treatment counting only ACTIVE payments (reversed ones excluded)
const PAID_CTE = `
    PaidPerTreatment AS (
        SELECT TreatmentID, SUM(Amount) AS TotalPaid
        FROM dbo.Payments
        WHERE PaymentStatus = 'Active'
        GROUP BY TreatmentID
    )
`;

function parseRange(query) {
    const valid = d => d && !Number.isNaN(Date.parse(d)) ? d : null;
    return { from: valid(query.from), to: valid(query.to) };
}

// GET /api/reports/summary?from=&to=
router.get("/summary", async (req, res) => {
    try {
        const { from, to } = parseRange(req.query);
        const pool = await poolPromise;

        const result = await pool.request()
            .input("from", sql.Date, from)
            .input("to", sql.Date, to)
            .query(`
                WITH ${PAID_CTE}
                SELECT
                    (SELECT ISNULL(SUM(Amount), 0) FROM dbo.Payments
                     WHERE PaymentStatus = 'Active'
                       AND (@from IS NULL OR PaymentDate >= @from)
                       AND (@to IS NULL OR PaymentDate < DATEADD(DAY, 1, @to))) AS TotalCollections,

                    (SELECT COUNT(*) FROM dbo.Payments
                     WHERE PaymentStatus = 'Active'
                       AND (@from IS NULL OR PaymentDate >= @from)
                       AND (@to IS NULL OR PaymentDate < DATEADD(DAY, 1, @to))) AS PaymentCount,

                    (SELECT ISNULL(SUM(Amount), 0) FROM dbo.Expenses
                     WHERE (@from IS NULL OR ExpenseDate >= @from)
                       AND (@to IS NULL OR ExpenseDate <= @to)) AS TotalExpenses,

                    (SELECT ISNULL(SUM(t.AgreedAmount - ISNULL(p.TotalPaid, 0)), 0)
                     FROM dbo.Treatments t
                     LEFT JOIN PaidPerTreatment p ON t.TreatmentID = p.TreatmentID
                     WHERE t.TreatmentStatus <> 'Cancelled'
                       AND t.AgreedAmount - ISNULL(p.TotalPaid, 0) > 0) AS OutstandingBalance
            `);

        const row = result.recordset[0];
        row.NetIncome = Number(row.TotalCollections) - Number(row.TotalExpenses);
        res.json(row);
    } catch (error) {
        console.error("Report summary error:", error);
        res.status(500).json({ message: "Unable to generate summary report." });
    }
});

// GET /api/reports/collections?from=&to=&group=day|month
// Uses a window function for the running total
router.get("/collections", async (req, res) => {
    try {
        const { from, to } = parseRange(req.query);
        const group = req.query.group === "month" ? "month" : "day";
        const len = group === "month" ? 7 : 10;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("from", sql.Date, from)
            .input("to", sql.Date, to)
            .query(`
                WITH Grouped AS (
                    SELECT
                        CONVERT(VARCHAR(${len}), PaymentDate, 23) AS Period,
                        COUNT(*) AS PaymentCount,
                        SUM(Amount) AS TotalCollected
                    FROM dbo.Payments
                    WHERE PaymentStatus = 'Active'
                      AND (@from IS NULL OR PaymentDate >= @from)
                      AND (@to IS NULL OR PaymentDate < DATEADD(DAY, 1, @to))
                    GROUP BY CONVERT(VARCHAR(${len}), PaymentDate, 23)
                )
                SELECT
                    Period,
                    PaymentCount,
                    TotalCollected,
                    SUM(TotalCollected) OVER (ORDER BY Period
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS RunningTotal
                FROM Grouped
                ORDER BY Period
            `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Collections report error:", error);
        res.status(500).json({ message: "Unable to generate collection report." });
    }
});

// GET /api/reports/outstanding
router.get("/outstanding", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            WITH ${PAID_CTE}
            SELECT
                t.TreatmentID,
                pt.PatientID,
                pt.PatientCode,
                pt.FullName AS PatientName,
                pt.Phone,
                tt.TypeName,
                t.AgreedAmount,
                ISNULL(p.TotalPaid, 0) AS TotalPaid,
                t.AgreedAmount - ISNULL(p.TotalPaid, 0) AS RemainingBalance,
                t.TreatmentStatus
            FROM dbo.Treatments t
            INNER JOIN dbo.Patients pt ON t.PatientID = pt.PatientID
            INNER JOIN dbo.TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
            LEFT JOIN PaidPerTreatment p ON t.TreatmentID = p.TreatmentID
            WHERE t.TreatmentStatus <> 'Cancelled'
              AND t.AgreedAmount - ISNULL(p.TotalPaid, 0) > 0
            ORDER BY RemainingBalance DESC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Outstanding report error:", error);
        res.status(500).json({ message: "Unable to generate outstanding report." });
    }
});

// GET /api/reports/by-category  (treatment-wise financial report, with ranking)
router.get("/by-category", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            WITH ${PAID_CTE},
            PerCategory AS (
                SELECT
                    tt.TypeName,
                    COUNT(t.TreatmentID) AS TreatmentCount,
                    SUM(t.AgreedAmount) AS TotalAgreed,
                    SUM(ISNULL(p.TotalPaid, 0)) AS TotalPaid
                FROM dbo.Treatments t
                INNER JOIN dbo.TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
                LEFT JOIN PaidPerTreatment p ON t.TreatmentID = p.TreatmentID
                WHERE t.TreatmentStatus <> 'Cancelled'
                GROUP BY tt.TypeName
            )
            SELECT
                TypeName, TreatmentCount, TotalAgreed, TotalPaid,
                TotalAgreed - TotalPaid AS Outstanding,
                RANK() OVER (ORDER BY TotalPaid DESC) AS CollectionRank
            FROM PerCategory
            ORDER BY CollectionRank
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Category report error:", error);
        res.status(500).json({ message: "Unable to generate treatment-wise report." });
    }
});

module.exports = router;
