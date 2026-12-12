USE DentalClinicDB;
GO

SELECT
    t.TreatmentID,
    p.PatientCode,
    p.FullName AS PatientName,
    tt.TypeName,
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
ORDER BY t.TreatmentID DESC;
GO

-------------------------------------INSTALLMENTS PLAN
USE DentalClinicDB;
GO

EXEC sp_help 'dbo.InstallmentSchedules';

SELECT
    s.ScheduleID,
    s.TreatmentID,
    p.PatientCode,
    p.FullName AS PatientName,
    tt.TypeName,
    t.AgreedAmount,
    s.DueDate,
    s.DueAmount,
    s.Notes
FROM dbo.InstallmentSchedules s
INNER JOIN dbo.Treatments t
    ON s.TreatmentID = t.TreatmentID
INNER JOIN dbo.Patients p
    ON t.PatientID = p.PatientID
INNER JOIN dbo.TreatmentTypes tt
    ON t.TreatmentTypeID = tt.TreatmentTypeID
ORDER BY s.DueDate;
GO

---------------------------------------------------

USE DentalClinicDB;
GO

SELECT
    s.ScheduleID,
    s.TreatmentID,
    p.PatientCode,
    p.FullName AS PatientName,
    tt.TypeName,
    s.DueDate,
    s.DueAmount,
    t.AgreedAmount,
    s.Notes
FROM InstallmentSchedules s
INNER JOIN Treatments t
    ON s.TreatmentID = t.TreatmentID
INNER JOIN Patients p
    ON t.PatientID = p.PatientID
INNER JOIN TreatmentTypes tt
    ON t.TreatmentTypeID = tt.TreatmentTypeID
ORDER BY s.TreatmentID, s.DueDate;
GO
------------------------------------------------

SELECT
    t.TreatmentID,
    p.FullName AS PatientName,
    t.AgreedAmount,
    ISNULL(SUM(s.DueAmount), 0) AS TotalScheduled,
    t.AgreedAmount - ISNULL(SUM(s.DueAmount), 0)
        AS UnscheduledAmount
FROM Treatments t
INNER JOIN Patients p
    ON t.PatientID = p.PatientID
LEFT JOIN InstallmentSchedules s
    ON t.TreatmentID = s.TreatmentID
GROUP BY
    t.TreatmentID,
    p.FullName,
    t.AgreedAmount;

--------------------------------------------------------

USE DentalClinicDB;
GO

SELECT
    TreatmentID,
    PatientID,
    TreatmentTypeID,
    DentistID,
    AgreedAmount,
    StartDate,
    EndDate,
    TreatmentStatus,
    LEN(TreatmentStatus) AS StatusLength
FROM dbo.Treatments
ORDER BY TreatmentID DESC;
GO
-----------------------------
SELECT
    TreatmentStatus,
    COUNT(*) AS TotalRecords
FROM dbo.Treatments
GROUP BY TreatmentStatus;
GO

----------------------------
USE DentalClinicDB;
GO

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
FROM dbo.Treatments t
INNER JOIN dbo.Patients p
    ON t.PatientID = p.PatientID
INNER JOIN dbo.TreatmentTypes tt
    ON t.TreatmentTypeID = tt.TreatmentTypeID
LEFT JOIN dbo.Staff s
    ON t.DentistID = s.StaffID
WHERE t.TreatmentID = 4;
GO