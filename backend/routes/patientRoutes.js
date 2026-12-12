
const express = require("express");
const router = express.Router();

const { sql, poolPromise } = require("../config/db");


// ======================================
// 1. GET ALL PATIENTS
// ======================================

router.get("/", async (req, res) => {
    try {
        const pool = await poolPromise;

        const result = await pool.request().query(`
            SELECT *
            FROM Patients
            ORDER BY PatientID DESC
        `);

        res.status(200).json({
            success: true,
            count: result.recordset.length,
            patients: result.recordset
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve patients."
        });
    }
});


// ======================================
// 2. SEARCH PATIENTS
// ======================================

router.get("/search", async (req, res) => {
    try {
        const term = req.query.term;

        if (!term || !term.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a search term."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("term", sql.VarChar(100), `%${term.trim()}%`)
            .query(`
                SELECT *
                FROM Patients
                WHERE FullName LIKE @term
                   OR PatientCode LIKE @term
                   OR Phone LIKE @term
                ORDER BY PatientID DESC
            `);

        res.status(200).json({
            success: true,
            count: result.recordset.length,
            patients: result.recordset
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Patient search failed."
        });
    }
});


// ======================================
// 3. GET SINGLE PATIENT
// ======================================

// ======================================
// PATIENT HISTORY (treatments + payments)
// ======================================
router.get("/:id/history", async (req, res) => {
    try {
        const patientId = Number(req.params.id);

        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({ message: "Invalid patient ID." });
        }

        const pool = await poolPromise;

        const treatments = await pool.request()
            .input("patientId", sql.Int, patientId)
            .query(`
                SELECT
                    t.TreatmentID,
                    tt.TypeName,
                    t.Description,
                    t.AgreedAmount,
                    t.StartDate,
                    t.TreatmentStatus,
                    ISNULL((SELECT SUM(p.Amount) FROM Payments p
                            WHERE p.TreatmentID = t.TreatmentID
                              AND p.PaymentStatus = 'Active'), 0) AS TotalPaid
                FROM Treatments t
                INNER JOIN TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
                WHERE t.PatientID = @patientId
                ORDER BY t.StartDate DESC, t.TreatmentID DESC
            `);

        // Dentists can see treatments but not financial transactions
        let payments = [];
        if (req.user?.role !== "Dentist") {
            const pay = await pool.request()
                .input("patientId", sql.Int, patientId)
                .query(`
                    SELECT p.PaymentID, p.TreatmentID, p.Amount, p.PaymentDate,
                           p.PaymentMethod, p.PaymentStatus
                    FROM Payments p
                    INNER JOIN Treatments t ON p.TreatmentID = t.TreatmentID
                    WHERE t.PatientID = @patientId
                    ORDER BY p.PaymentDate DESC, p.PaymentID DESC
                `);
            payments = pay.recordset;
        }

        res.json({
            treatments: treatments.recordset.map(t => ({
                ...t,
                RemainingBalance: Number(t.AgreedAmount) - Number(t.TotalPaid)
            })),
            payments,
            canSeePayments: req.user?.role !== "Dentist"
        });
    } catch (error) {
        console.error("Patient history error:", error.message);
        res.status(500).json({ message: "Unable to load patient history." });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const patientId = Number(req.params.id);

        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient ID."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("patientId", sql.Int, patientId)
            .query(`
                SELECT *
                FROM Patients
                WHERE PatientID = @patientId
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        res.status(200).json({
            success: true,
            patient: result.recordset[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve patient."
        });
    }
});



// ADD NEW PATIENT - AUTO-GENERATED PATIENT CODE

router.post("/", async (req, res) => {
    try {
        const {
            FullName,
            Gender,
            DateOfBirth,
            Phone,
            Email,
            Address
        } = req.body;

        // Validate required field
        if (!FullName || !FullName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Patient full name is required."
            });
        }

        if (FullName.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Patient name cannot exceed 100 characters."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()

            .input("FullName", sql.VarChar(100), FullName.trim())
            .input("Gender", sql.VarChar(20), Gender || null)
            .input("DateOfBirth", sql.Date, DateOfBirth || null)
            .input("Phone", sql.VarChar(20), Phone?.trim() || null)
            .input("Email", sql.VarChar(150), Email?.trim() || null)
            .input("Address", sql.VarChar(300), Address?.trim() || null)

            .query(`
                DECLARE @PatientNumber BIGINT =
                    NEXT VALUE FOR dbo.PatientCodeSequence;

                DECLARE @PatientCode VARCHAR(20) =
                    CONCAT('PAT-', FORMAT(@PatientNumber, '000000'));

                INSERT INTO Patients
                (
                    PatientCode,
                    FullName,
                    Gender,
                    DateOfBirth,
                    Phone,
                    Email,
                    Address
                )
                OUTPUT INSERTED.*
                VALUES
                (
                    @PatientCode,
                    @FullName,
                    @Gender,
                    @DateOfBirth,
                    @Phone,
                    @Email,
                    @Address
                );
            `);

        res.status(201).json({
            success: true,
            message: "Patient registered successfully.",
            patient: result.recordset[0]
        });

    } catch (error) {
        console.error("Patient registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to register patient."
        });
    }
});


// ======================================
// 5. UPDATE PATIENT
// ======================================

router.put("/:id", async (req, res) => {
    try {
        const patientId = Number(req.params.id);

        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient ID."
            });
        }

        const {
            FullName,
            Gender,
            DateOfBirth,
            Phone,
            Email,
            Address,
            IsActive
        } = req.body;

        if (!FullName || !FullName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Patient name is required."
            });
        }

        if (typeof IsActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "IsActive must be true or false."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()

            .input("PatientID", sql.Int, patientId)
            .input("FullName", sql.VarChar(100), FullName.trim())
            .input("Gender", sql.VarChar(20), Gender || null)
            .input("DateOfBirth", sql.Date, DateOfBirth || null)
            .input("Phone", sql.VarChar(20), Phone || null)
            .input("Email", sql.VarChar(150), Email || null)
            .input("Address", sql.VarChar(300), Address || null)
            .input("IsActive", sql.Bit, IsActive)

            .query(`
                UPDATE Patients
                SET
                    FullName = @FullName,
                    Gender = @Gender,
                    DateOfBirth = @DateOfBirth,
                    Phone = @Phone,
                    Email = @Email,
                    Address = @Address,
                    IsActive = @IsActive
                OUTPUT INSERTED.*
                WHERE PatientID = @PatientID
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Patient updated successfully.",
            patient: result.recordset[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to update patient."
        });
    }
});


// ======================================
// 6. ACTIVATE / DEACTIVATE PATIENT
// ======================================

router.patch("/:id/status", async (req, res) => {
    try {
        const patientId = Number(req.params.id);
        const { IsActive } = req.body;

        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient ID."
            });
        }

        if (typeof IsActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "IsActive must be true or false."
            });
        }

        const pool = await poolPromise;

        const result = await pool.request()
            .input("PatientID", sql.Int, patientId)
            .input("IsActive", sql.Bit, IsActive)
            .query(`
                UPDATE Patients
                SET IsActive = @IsActive
                OUTPUT INSERTED.*
                WHERE PatientID = @PatientID
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Patient not found."
            });
        }

        res.status(200).json({
            success: true,
            message: IsActive
                ? "Patient activated successfully."
                : "Patient deactivated successfully.",
            patient: result.recordset[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Unable to change patient status."
        });
    }
});


module.exports = router;
