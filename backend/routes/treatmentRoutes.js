
const express = require("express");
const router = express.Router();

const { sql, poolPromise } = require("../config/db");

// Allowed treatment statuses
const allowedStatuses = [
    "Pending",
    "Ongoing",
    "Completed",
    "Cancelled"
];

// GET: Treatment form dropdown data
router.get("/options", async (req, res) => {
    try {
        const pool = await poolPromise;

        const patients = await pool.request().query(`
            SELECT PatientID, PatientCode, FullName
            FROM Patients
            WHERE IsActive = 1
            ORDER BY FullName
        `);

        const types = await pool.request().query(`
            SELECT TreatmentTypeID, TypeName
            FROM TreatmentTypes
            ORDER BY TypeName
        `);

        const staff = await pool.request().query(`
            SELECT StaffID, FullName, JobTitle
            FROM Staff
            WHERE IsActive = 1
            ORDER BY FullName
        `);

        res.json({
            patients: patients.recordset,
            treatmentTypes: types.recordset,
            staff: staff.recordset
        });

    } catch (error) {
        console.error("Treatment options error:", error);
        res.status(500).json({
            message: "Unable to load form options.",
            sqlError: error.originalError?.info?.message || error.message
        });
    }
});


// GET: All treatments
router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;
        const { search = "", status = "", type = "" } = req.query;

        const request = pool.request();

        request.input("search", sql.VarChar(100), `%${search}%`);
        request.input("status", sql.VarChar(30), status);
        request.input("type", sql.Int, type ? Number(type) : null);

        const result = await request.query(`
            SELECT
                t.TreatmentID,
                t.PatientID,
                p.PatientCode,
                p.FullName AS PatientName,
                t.TreatmentTypeID,
                tt.TypeName,
                t.DentistID,
                s.FullName AS DentistName,
                t.Description,
                t.AgreedAmount,
                t.StartDate,
                t.EndDate,
                t.TreatmentStatus
            FROM Treatments t
            INNER JOIN Patients p
                ON t.PatientID = p.PatientID
            INNER JOIN TreatmentTypes tt
                ON t.TreatmentTypeID = tt.TreatmentTypeID
            LEFT JOIN Staff s
                ON t.DentistID = s.StaffID
            WHERE
                (@search = '%%'
                 OR p.FullName LIKE @search
                 OR p.PatientCode LIKE @search)
                AND (@status = '' OR t.TreatmentStatus = @status)
                AND (@type IS NULL OR t.TreatmentTypeID = @type)
            ORDER BY t.TreatmentID DESC
        `);

        res.json(result.recordset);

    } catch (error) {
        console.error("Get treatments error:", error);

        res.status(500).json({
            message: "Unable to fetch treatments.",
            sqlError: error.originalError?.info?.message || error.message
        });
    }
});


// GET: Single treatment
router.get("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid treatment ID."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, id)
            .query(`
                SELECT
                    t.TreatmentID,
                    t.PatientID,
                    p.PatientCode,
                    p.FullName AS PatientName,
                    t.TreatmentTypeID,
                    tt.TypeName,
                    t.DentistID,
                    s.FullName AS DentistName,
                    t.Description,
                    t.AgreedAmount,
                    t.StartDate,
                    t.EndDate,
                    t.TreatmentStatus
                FROM Treatments t
                INNER JOIN Patients p
                    ON t.PatientID = p.PatientID
                INNER JOIN TreatmentTypes tt
                    ON t.TreatmentTypeID = tt.TreatmentTypeID
                LEFT JOIN Staff s
                    ON t.DentistID = s.StaffID
                WHERE t.TreatmentID = @id
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                message: "Treatment not found."
            });
        }

        res.json(result.recordset[0]);

    } catch (error) {
        console.error("Get treatment error:", error);

        res.status(500).json({
            message: "Unable to fetch treatment.",
            sqlError: error.originalError?.info?.message || error.message
        });
    }
});


// Shared validation for add and edit
function validateTreatment(data) {
    const {
        PatientID,
        TreatmentTypeID,
        DentistID,
        AgreedAmount,
        StartDate,
        EndDate,
        TreatmentStatus
    } = data;

    if (!Number.isInteger(Number(PatientID)) || Number(PatientID) <= 0) {
        return "Please select a valid patient.";
    }

    if (!Number.isInteger(Number(TreatmentTypeID)) ||
        Number(TreatmentTypeID) <= 0) {
        return "Please select a valid treatment type.";
    }

    if (
        DentistID !== null &&
        DentistID !== undefined &&
        DentistID !== "" &&
        (!Number.isInteger(Number(DentistID)) || Number(DentistID) <= 0)
    ) {
        return "Please select a valid dentist.";
    }

    if (
        AgreedAmount === "" ||
        AgreedAmount === null ||
        AgreedAmount === undefined ||
        !Number.isFinite(Number(AgreedAmount)) ||
        Number(AgreedAmount) <= 0
    ) {
        return "Agreed amount must be greater than zero.";
    }

    if (Number(AgreedAmount) > 9999999999.99) {
        return "Agreed amount is too large.";
    }

    if (!StartDate || Number.isNaN(Date.parse(StartDate))) {
        return "Please enter a valid start date.";
    }

    if (EndDate && Number.isNaN(Date.parse(EndDate))) {
        return "Please enter a valid end date.";
    }

    if (EndDate && EndDate < StartDate) {
        return "End date cannot be before start date.";
    }

    if (
        TreatmentStatus &&
        !allowedStatuses.includes(TreatmentStatus)
    ) {
        return "Invalid treatment status.";
    }

    return null;
}


// POST: Add treatment
router.post("/", async (req, res) => {
    try {
        const validationError = validateTreatment(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const {
            PatientID,
            TreatmentTypeID,
            DentistID,
            Description,
            AgreedAmount,
            StartDate,
            EndDate,
            TreatmentStatus
        } = req.body;

        const pool = await poolPromise;

        const result = await pool.request()
            .input("PatientID", sql.Int, Number(PatientID))
            .input("TreatmentTypeID", sql.Int, Number(TreatmentTypeID))
            .input(
                "DentistID",
                sql.Int,
                DentistID ? Number(DentistID) : null
            )
            .input("Description", sql.VarChar(500), Description || "")
            .input("AgreedAmount", sql.Decimal(12, 2), Number(AgreedAmount))
            .input("StartDate", sql.Date, StartDate)
            .input("EndDate", sql.Date, EndDate || null)
            .input(
                "TreatmentStatus",
                sql.VarChar(30),
                TreatmentStatus || "Ongoing"
            )
            .query(`
                INSERT INTO Treatments (
                    PatientID,
                    TreatmentTypeID,
                    DentistID,
                    Description,
                    AgreedAmount,
                    StartDate,
                    EndDate,
                    TreatmentStatus
                )
                OUTPUT INSERTED.TreatmentID
                VALUES (
                    @PatientID,
                    @TreatmentTypeID,
                    @DentistID,
                    @Description,
                    @AgreedAmount,
                    @StartDate,
                    @EndDate,
                    @TreatmentStatus
                )
            `);

        res.status(201).json({
            message: "Treatment added successfully.",
            TreatmentID: result.recordset[0].TreatmentID
        });

    } catch (error) {
        console.error("Add treatment error:", error);

        res.status(500).json({
            message: "Unable to add treatment.",
            sqlError: error.originalError?.info?.message || error.message
        });
    }
});


// PUT: Update treatment
router.put("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid treatment ID."
            });
        }

        const validationError = validateTreatment(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const {
            PatientID,
            TreatmentTypeID,
            DentistID,
            Description,
            AgreedAmount,
            StartDate,
            EndDate,
            TreatmentStatus
        } = req.body;

        const pool = await poolPromise;

        const result = await pool.request()
            .input("id", sql.Int, id)
            .input("PatientID", sql.Int, Number(PatientID))
            .input("TreatmentTypeID", sql.Int, Number(TreatmentTypeID))
            .input(
                "DentistID",
                sql.Int,
                DentistID ? Number(DentistID) : null
            )
            .input("Description", sql.VarChar(500), Description || "")
            .input("AgreedAmount", sql.Decimal(12, 2), Number(AgreedAmount))
            .input("StartDate", sql.Date, StartDate)
            .input("EndDate", sql.Date, EndDate || null)
            .input("TreatmentStatus", sql.VarChar(30), TreatmentStatus)
            .query(`
                UPDATE Treatments
                SET
                    PatientID = @PatientID,
                    TreatmentTypeID = @TreatmentTypeID,
                    DentistID = @DentistID,
                    Description = @Description,
                    AgreedAmount = @AgreedAmount,
                    StartDate = @StartDate,
                    EndDate = @EndDate,
                    TreatmentStatus = @TreatmentStatus
                WHERE TreatmentID = @id;

                SELECT @@ROWCOUNT AS RowsAffected;
            `);

        if (result.recordset[0].RowsAffected === 0) {
            return res.status(404).json({
                message: "Treatment not found."
            });
        }

        res.json({
            message: "Treatment updated successfully."
        });

    } catch (error) {
        console.error("Update treatment error:", error);

        res.status(500).json({
            message: "Unable to update treatment.",
            sqlError: error.originalError?.info?.message || error.message
        });
    }
});

module.exports = router;
