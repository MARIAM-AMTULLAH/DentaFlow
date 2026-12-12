
const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../config/db");
const { authorize } = require("../middleware/auth");
const logActivity = require("../utils/logActivity");

// GET /api/payments
// Get all payments with patient and treatment information
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                p.PaymentID,
                p.TreatmentID,
                p.ScheduleID,
                p.RecordedByUserID,
                p.Amount,
                p.PaymentDate,
                p.PaymentMethod,
                p.PaymentStatus,
                p.ReversalReason,
                p.ReversedAt,
                pt.PatientID,
                pt.PatientCode,
                pt.FullName AS PatientName,
                t.Description AS TreatmentDescription
            FROM Payments p
            INNER JOIN Treatments t
                ON p.TreatmentID = t.TreatmentID
            INNER JOIN Patients pt
                ON t.PatientID = pt.PatientID
            ORDER BY p.PaymentDate DESC, p.PaymentID DESC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Get payments error:", error);
        res.status(500).json({
            message: "Unable to retrieve payments."
        });
    }
});

// GET /api/payments/options
// Get treatments, schedules and users for payment form
router.get("/options", async (req, res) => {
    try {
        const pool = await poolPromise;

        const treatments = await pool.request().query(`
            SELECT
                t.TreatmentID,
                t.PatientID,
                t.AgreedAmount,
                t.Description,
                p.PatientCode,
                p.FullName AS PatientName
            FROM Treatments t
            INNER JOIN Patients p
                ON t.PatientID = p.PatientID
            WHERE t.TreatmentStatus NOT IN ('Cancelled')
            ORDER BY p.FullName
        `);

        const schedules = await pool.request().query(`
            SELECT
                s.ScheduleID,
                s.TreatmentID,
                s.DueDate,
                s.DueAmount,
                s.Notes
            FROM InstallmentSchedules s
            ORDER BY s.DueDate
        `);

        const users = await pool.request().query(`
            SELECT UserID, FullName, Email
            FROM Users
            WHERE IsActive = 1
            ORDER BY FullName
        `);

        const methods = await pool.request().query(`
            SELECT
                LTRIM(RTRIM(
                    REPLACE(
                        REPLACE(
                            definition,
                            '([PaymentMethod]=',
                            ''
                        ),
                        ')',
                        ''
                    )
                )) AS ConstraintDefinition
            FROM sys.check_constraints
            WHERE name = 'CK_Payments_Method'
        `);

        res.json({
            treatments: treatments.recordset,
            schedules: schedules.recordset,
            users: users.recordset,
            paymentMethodConstraint: methods.recordset
        });
    } catch (error) {
        console.error("Payment options error:", error);
        res.status(500).json({
            message: "Unable to load payment options."
        });
    }
});

// GET /api/payments/:id/receipt
// Receipt data including previous and remaining balance
router.get("/:id/receipt", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("PaymentID", sql.Int, req.params.id)
            .query(`
                SELECT
                    p.PaymentID, p.TreatmentID, p.ScheduleID, p.Amount,
                    p.PaymentDate, p.PaymentMethod, p.PaymentStatus,
                    p.ReversalReason, p.ReversedAt,
                    pt.PatientCode, pt.FullName AS PatientName, pt.Phone,
                    t.Description AS TreatmentDescription, t.AgreedAmount,
                    tt.TypeName,
                    u.FullName AS ReceivedBy,
                    ISNULL((
                        SELECT SUM(x.Amount)
                        FROM Payments x
                        WHERE x.TreatmentID = p.TreatmentID
                          AND x.PaymentStatus = 'Active'
                          AND (x.PaymentDate < p.PaymentDate
                               OR (x.PaymentDate = p.PaymentDate AND x.PaymentID < p.PaymentID))
                    ), 0) AS PaidBefore
                FROM Payments p
                INNER JOIN Treatments t ON p.TreatmentID = t.TreatmentID
                INNER JOIN Patients pt ON t.PatientID = pt.PatientID
                INNER JOIN TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
                LEFT JOIN Users u ON p.RecordedByUserID = u.UserID
                WHERE p.PaymentID = @PaymentID
            `);

        if (!result.recordset.length) {
            return res.status(404).json({ message: "Payment not found." });
        }

        const row = result.recordset[0];
        const previousBalance = Number(row.AgreedAmount) - Number(row.PaidBefore);
        const amount = row.PaymentStatus === "Active" ? Number(row.Amount) : 0;

        res.json({
            ...row,
            PreviousBalance: previousBalance,
            RemainingBalance: previousBalance - amount
        });
    } catch (error) {
        console.error("Receipt error:", error);
        res.status(500).json({ message: "Unable to generate receipt." });
    }
});

// GET /api/payments/:id
// Get a single payment
router.get("/:id", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("PaymentID", sql.Int, req.params.id)
            .query(`
                SELECT
                    p.*,
                    pt.PatientCode,
                    pt.FullName AS PatientName,
                    t.Description AS TreatmentDescription
                FROM Payments p
                INNER JOIN Treatments t
                    ON p.TreatmentID = t.TreatmentID
                INNER JOIN Patients pt
                    ON t.PatientID = pt.PatientID
                WHERE p.PaymentID = @PaymentID
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                message: "Payment not found."
            });
        }

        res.json(result.recordset[0]);
    } catch (error) {
        console.error("Get payment details error:", error);
        res.status(500).json({
            message: "Unable to retrieve payment details."
        });
    }
});

// POST /api/payments
// Record a new payment
router.post("/", async (req, res) => {
    try {
        const {
            TreatmentID,
            ScheduleID,
            RecordedByUserID,
            Amount,
            PaymentDate,
            PaymentMethod
        } = req.body;

        if (!TreatmentID || !RecordedByUserID ||
            Amount === undefined || Amount === null ||
            !PaymentMethod) {
            return res.status(400).json({
                message: "Treatment, recorder, amount and method are required."
            });
        }

        const amount = Number(Amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Payment amount must be greater than zero."
            });
        }

        if (Number.isNaN(Date.parse(PaymentDate || new Date().toISOString()))) {
            return res.status(400).json({
                message: "Invalid payment date."
            });
        }

        const pool = await poolPromise;

        const transaction = new sql.Transaction(pool);
        await transaction.begin();

        try {
            const request = new sql.Request(transaction);

            request.input("TreatmentID", sql.Int, Number(TreatmentID));
            request.input(
                "ScheduleID",
                sql.Int,
                ScheduleID ? Number(ScheduleID) : null
            );
            request.input(
                "RecordedByUserID",
                sql.Int,
                Number(RecordedByUserID)
            );
            request.input("Amount", sql.Decimal(12, 2), amount);
            request.input(
                "PaymentDate",
                sql.DateTime,
                PaymentDate ? new Date(PaymentDate) : new Date()
            );
            request.input("PaymentMethod", sql.VarChar(30), PaymentMethod);

            const result = await request.query(`
                DECLARE @AgreedAmount DECIMAL(12,2);
                DECLARE @PaidAmount DECIMAL(12,2);

                SELECT @AgreedAmount = AgreedAmount
                FROM Treatments WITH (UPDLOCK, HOLDLOCK)
                WHERE TreatmentID = @TreatmentID
                  AND TreatmentStatus <> 'Cancelled';

                IF @AgreedAmount IS NULL
                    THROW 50001, 'Treatment not found or cancelled.', 1;

                IF NOT EXISTS (
                    SELECT 1 FROM Users
                    WHERE UserID = @RecordedByUserID
                      AND IsActive = 1
                )
                    THROW 50002, 'Selected recorder is not an active user.', 1;

                IF @ScheduleID IS NOT NULL
                   AND NOT EXISTS (
                       SELECT 1
                       FROM InstallmentSchedules
                       WHERE ScheduleID = @ScheduleID
                         AND TreatmentID = @TreatmentID
                   )
                    THROW 50003, 'Selected installment does not belong to this treatment.', 1;

                SELECT @PaidAmount = ISNULL(SUM(Amount), 0)
                FROM Payments
                WHERE TreatmentID = @TreatmentID
                  AND PaymentStatus = 'Active';

                IF @PaidAmount + @Amount > @AgreedAmount
                    THROW 50004, 'Payment exceeds the remaining treatment balance.', 1;

                INSERT INTO Payments (
                    TreatmentID,
                    ScheduleID,
                    RecordedByUserID,
                    Amount,
                    PaymentDate,
                    PaymentMethod,
                    PaymentStatus
                )
                VALUES (
                    @TreatmentID,
                    @ScheduleID,
                    @RecordedByUserID,
                    @Amount,
                    @PaymentDate,
                    @PaymentMethod,
                    'Active'
                );

                SELECT SCOPE_IDENTITY() AS PaymentID;
            `);

            await transaction.commit();

            await logActivity(Number(RecordedByUserID), "Payment Recorded", "Payments",
                Number(result.recordset[0].PaymentID),
                `Rs. ${amount} (${PaymentMethod}) for treatment ${TreatmentID}`);

            res.status(201).json({
                message: "Payment recorded successfully.",
                PaymentID: result.recordset[0].PaymentID
            });
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error("Record payment error:", error);

        res.status(400).json({
            message: error.message || "Unable to record payment."
        });
    }
});

// PATCH /api/payments/:id/reverse
// Reverse a payment without deleting it
router.patch("/:id/reverse", authorize("Administrator"), async (req, res) => {
    try {
        const { ReversalReason } = req.body;

        if (!ReversalReason || !ReversalReason.trim()) {
            return res.status(400).json({
                message: "Reversal reason is required."
            });
        }

        if (ReversalReason.trim().length > 300) {
            return res.status(400).json({
                message: "Reversal reason cannot exceed 300 characters."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("PaymentID", sql.Int, req.params.id)
            .input(
                "ReversalReason",
                sql.VarChar(300),
                ReversalReason.trim()
            )
            .query(`
                UPDATE Payments
                SET
                    PaymentStatus = 'Reversed',
                    ReversalReason = @ReversalReason,
                    ReversedAt = SYSDATETIME()
                WHERE PaymentID = @PaymentID
                  AND PaymentStatus = 'Active';

                SELECT @@ROWCOUNT AS RowsAffected;
            `);

        if (result.recordset[0].RowsAffected === 0) {
            return res.status(400).json({
                message: "Payment not found or already reversed."
            });
        }

        await logActivity(req.user?.id, "Payment Reversed", "Payments",
            Number(req.params.id), ReversalReason.trim());

        res.json({
            message: "Payment reversed successfully."
        });
    } catch (error) {
        console.error("Reverse payment error:", error);
        res.status(500).json({
            message: "Unable to reverse payment."
        });
    }
});

module.exports = router;
