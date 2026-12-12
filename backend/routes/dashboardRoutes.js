
const express = require("express");
const router = express.Router();

const { poolPromise } = require("../config/db");
const { authorize } = require("../middleware/auth");

// GET Dashboard Summary
router.get("/summary", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                (SELECT COUNT(*)
                 FROM Patients) AS TotalPatients,

                (SELECT COUNT(*)
                 FROM Patients
                 WHERE IsActive = 1) AS ActivePatients,

                (SELECT COUNT(*)
                 FROM Treatments) AS TotalTreatments,

                (SELECT COALESCE(SUM(Amount), 0)
                 FROM Expenses) AS TotalExpenses
        `);

        res.status(200).json({
            success: true,
            summary: result.recordset[0]
        });

    } catch (error) {
        console.error("Dashboard summary error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load dashboard summary."
        });
    }
});

// GET Financial dashboard data (administrator & receptionist)
router.get("/financial", authorize("Administrator", "Receptionist"), async (req, res) => {
    try {
        const pool = await poolPromise;

        const totals = await pool.request().query(`
            WITH PaidPerTreatment AS (
                SELECT TreatmentID, SUM(Amount) AS TotalPaid
                FROM Payments WHERE PaymentStatus = 'Active'
                GROUP BY TreatmentID
            )
            SELECT
                (SELECT COALESCE(SUM(Amount), 0) FROM Payments
                 WHERE PaymentStatus = 'Active') AS TotalCollections,
                (SELECT COALESCE(SUM(t.AgreedAmount - COALESCE(p.TotalPaid, 0)), 0)
                 FROM Treatments t
                 LEFT JOIN PaidPerTreatment p ON t.TreatmentID = p.TreatmentID
                 WHERE t.TreatmentStatus <> 'Cancelled'
                   AND t.AgreedAmount - COALESCE(p.TotalPaid, 0) > 0) AS OutstandingBalance,
                (SELECT COUNT(*) FROM Treatments WHERE TreatmentStatus = 'Ongoing') AS OngoingTreatments,
                (SELECT COUNT(*) FROM Treatments WHERE TreatmentStatus = 'Completed') AS CompletedTreatments
        `);

        const monthly = await pool.request().query(`
            SELECT TOP 6 * FROM (
                SELECT CONVERT(VARCHAR(7), PaymentDate, 23) AS Period,
                       SUM(Amount) AS TotalCollected
                FROM Payments
                WHERE PaymentStatus = 'Active'
                GROUP BY CONVERT(VARCHAR(7), PaymentDate, 23)
            ) m ORDER BY Period DESC
        `);

        const recent = await pool.request().query(`
            SELECT TOP 5 p.PaymentID, p.Amount, p.PaymentDate, p.PaymentMethod,
                   pt.FullName AS PatientName
            FROM Payments p
            INNER JOIN Treatments t ON p.TreatmentID = t.TreatmentID
            INNER JOIN Patients pt ON t.PatientID = pt.PatientID
            WHERE p.PaymentStatus = 'Active'
            ORDER BY p.PaymentDate DESC, p.PaymentID DESC
        `);

        const upcoming = await pool.request().query(`
            SELECT TOP 5 s.ScheduleID, s.DueDate, s.DueAmount, pt.FullName AS PatientName
            FROM InstallmentSchedules s
            INNER JOIN Treatments t ON s.TreatmentID = t.TreatmentID
            INNER JOIN Patients pt ON t.PatientID = pt.PatientID
            WHERE s.DueDate >= CAST(GETDATE() AS DATE)
              AND t.TreatmentStatus <> 'Cancelled'
              AND NOT EXISTS (
                  SELECT 1 FROM Payments p
                  WHERE p.ScheduleID = s.ScheduleID AND p.PaymentStatus = 'Active')
            ORDER BY s.DueDate
        `);

        res.json({
            success: true,
            totals: totals.recordset[0],
            monthly: monthly.recordset.reverse(),
            recentPayments: recent.recordset,
            upcomingInstallments: upcoming.recordset
        });
    } catch (error) {
        console.error("Dashboard financial error:", error.message);
        res.status(500).json({ success: false, message: "Unable to load financial data." });
    }
});

module.exports = router;
