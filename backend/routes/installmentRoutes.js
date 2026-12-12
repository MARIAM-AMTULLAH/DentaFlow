
const express = require("express");
const router = express.Router();
const { sql, poolPromise } = require("../config/db");

// GET: List all installment schedules
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;
        const search = req.query.search || "";
        const treatmentId = req.query.treatmentId || "";

        const request = pool.request()
            .input("search", sql.VarChar(100), `%${search}%`)
            .input(
                "treatmentId",
                sql.Int,
                treatmentId ? Number(treatmentId) : null
            );

        const result = await request.query(`
            SELECT
                s.ScheduleID,
                s.TreatmentID,
                s.DueDate,
                s.DueAmount,
                s.Notes,
                p.PatientID,
                p.PatientCode,
                p.FullName AS PatientName,
                tt.TypeName,
                t.AgreedAmount
            FROM InstallmentSchedules s
            INNER JOIN Treatments t
                ON s.TreatmentID = t.TreatmentID
            INNER JOIN Patients p
                ON t.PatientID = p.PatientID
            INNER JOIN TreatmentTypes tt
                ON t.TreatmentTypeID = tt.TreatmentTypeID
            WHERE
                (@search = '%%'
                 OR p.FullName LIKE @search
                 OR p.PatientCode LIKE @search)
                AND (@treatmentId IS NULL
                     OR s.TreatmentID = @treatmentId)
            ORDER BY s.DueDate ASC, s.ScheduleID ASC
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Get schedules error:", error);
        res.status(500).json({ message: "Unable to fetch schedules." });
    }
});


// GET: Dropdown data for schedule forms
router.get("/options", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT
                t.TreatmentID,
                p.PatientCode,
                p.FullName AS PatientName,
                tt.TypeName,
                t.AgreedAmount
            FROM Treatments t
            INNER JOIN Patients p
                ON t.PatientID = p.PatientID
            INNER JOIN TreatmentTypes tt
                ON t.TreatmentTypeID = tt.TreatmentTypeID
            WHERE t.TreatmentStatus <> 'Cancelled'
            ORDER BY p.FullName
        `);

        res.json(result.recordset);
    } catch (error) {
        console.error("Schedule options error:", error);
        res.status(500).json({ message: "Unable to load treatment options." });
    }
});


// GET: One installment schedule
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: "Invalid schedule ID." });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                SELECT
                    s.ScheduleID,
                    s.TreatmentID,
                    s.DueDate,
                    s.DueAmount,
                    s.Notes,
                    p.PatientCode,
                    p.FullName AS PatientName,
                    tt.TypeName,
                    t.AgreedAmount
                FROM InstallmentSchedules s
                INNER JOIN Treatments t
                    ON s.TreatmentID = t.TreatmentID
                INNER JOIN Patients p
                    ON t.PatientID = p.PatientID
                INNER JOIN TreatmentTypes tt
                    ON t.TreatmentTypeID = tt.TreatmentTypeID
                WHERE s.ScheduleID = @id
            `);

        if (!result.recordset.length) {
            return res.status(404).json({ message: "Schedule not found." });
        }

        res.json(result.recordset[0]);
    } catch (error) {
        console.error("Get schedule error:", error);
        res.status(500).json({ message: "Unable to fetch schedule." });
    }
});


// Shared validation
function validateSchedule(data) {
    const { TreatmentID, DueDate, DueAmount } = data;

    if (!Number.isInteger(Number(TreatmentID)) ||
        Number(TreatmentID) <= 0) {
        return "Please select a valid treatment.";
    }

    if (!DueDate || Number.isNaN(Date.parse(DueDate))) {
        return "Please enter a valid due date.";
    }

    if (!Number.isFinite(Number(DueAmount)) ||
        Number(DueAmount) <= 0 ||
        Number(DueAmount) > 9999999999.99) {
        return "Installment amount must be greater than zero.";
    }

    return null;
}


// POST: Add installment schedule
router.post("/", async (req, res) => {
    try {
        const validationError = validateSchedule(req.body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const { TreatmentID, DueDate, DueAmount, Notes } = req.body;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("TreatmentID", sql.Int, Number(TreatmentID))
            .input("DueDate", sql.Date, DueDate)
            .input("DueAmount", sql.Decimal(12, 2), Number(DueAmount))
            .input("Notes", sql.VarChar(500), Notes || "")
            .query(`
                SET XACT_ABORT ON;
                BEGIN TRANSACTION;

                DECLARE @AgreedAmount DECIMAL(12,2);
                DECLARE @ScheduledTotal DECIMAL(12,2);
                DECLARE @NewScheduleID INT;

                SELECT @AgreedAmount = AgreedAmount
                FROM Treatments WITH (UPDLOCK, HOLDLOCK)
                WHERE TreatmentID = @TreatmentID
                  AND TreatmentStatus <> 'Cancelled';

                IF @AgreedAmount IS NULL
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50001, 'Treatment not found or cancelled.', 1;
                END;

                SELECT @ScheduledTotal =
                    ISNULL(SUM(DueAmount), 0)
                FROM InstallmentSchedules
                WHERE TreatmentID = @TreatmentID;

                IF @ScheduledTotal + @DueAmount > @AgreedAmount
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50002, 'Total scheduled installments cannot exceed the agreed treatment amount.', 1;
                END;

                INSERT INTO InstallmentSchedules
                    (TreatmentID, DueDate, DueAmount, Notes)
                VALUES
                    (@TreatmentID, @DueDate, @DueAmount, @Notes);

                SET @NewScheduleID = SCOPE_IDENTITY();

                COMMIT TRANSACTION;

                SELECT @NewScheduleID AS ScheduleID;
            `);

        res.status(201).json({
            message: "Installment schedule added successfully.",
            ScheduleID: result.recordset[0].ScheduleID
        });
    } catch (error) {
        console.error("Add schedule error:", error);
        res.status(400).json({
            message: error.originalError?.info?.message ||
                error.message ||
                "Unable to add installment schedule."
        });
    }
});


// PUT: Edit installment schedule
router.put("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: "Invalid schedule ID." });
        }

        const validationError = validateSchedule(req.body);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const { TreatmentID, DueDate, DueAmount, Notes } = req.body;
        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("TreatmentID", sql.Int, Number(TreatmentID))
            .input("DueDate", sql.Date, DueDate)
            .input("DueAmount", sql.Decimal(12, 2), Number(DueAmount))
            .input("Notes", sql.VarChar(500), Notes || "")
            .query(`
                SET XACT_ABORT ON;
                BEGIN TRANSACTION;

                IF NOT EXISTS (
                    SELECT 1
                    FROM InstallmentSchedules WITH (UPDLOCK, HOLDLOCK)
                    WHERE ScheduleID = @id
                )
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50003, 'Schedule not found.', 1;
                END;

                IF EXISTS (
                    SELECT 1
                    FROM Payments
                    WHERE ScheduleID = @id
                )
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50004, 'This installment has linked payment records and cannot be edited.', 1;
                END;

                DECLARE @AgreedAmount DECIMAL(12,2);
                DECLARE @OtherScheduledTotal DECIMAL(12,2);

                SELECT @AgreedAmount = AgreedAmount
                FROM Treatments WITH (UPDLOCK, HOLDLOCK)
                WHERE TreatmentID = @TreatmentID
                  AND TreatmentStatus <> 'Cancelled';

                IF @AgreedAmount IS NULL
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50005, 'Treatment not found or cancelled.', 1;
                END;

                SELECT @OtherScheduledTotal =
                    ISNULL(SUM(DueAmount), 0)
                FROM InstallmentSchedules
                WHERE TreatmentID = @TreatmentID
                  AND ScheduleID <> @id;

                IF @OtherScheduledTotal + @DueAmount > @AgreedAmount
                BEGIN
                    ROLLBACK TRANSACTION;
                    THROW 50006, 'Total scheduled installments cannot exceed the agreed treatment amount.', 1;
                END;

                UPDATE InstallmentSchedules
                SET
                    TreatmentID = @TreatmentID,
                    DueDate = @DueDate,
                    DueAmount = @DueAmount,
                    Notes = @Notes
                WHERE ScheduleID = @id;

                COMMIT TRANSACTION;

                SELECT 1 AS Updated;
            `);

        res.json({ message: "Installment schedule updated successfully." });
    } catch (error) {
        console.error("Update schedule error:", error);
        res.status(400).json({
            message: error.originalError?.info?.message ||
                error.message ||
                "Unable to update installment schedule."
        });
    }
});

module.exports = router;
