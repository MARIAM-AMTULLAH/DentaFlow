/* =====================================================================
   DentaFlow - Advanced Database Features (SQL Server)
   Covers SRS section 5: views, CTEs, window functions, transactions,
   indexing / query analysis, backup & recovery.
   Run after the base schema (SQLQuery4_backend.sql) has been created.
   ===================================================================== */
USE DentalClinicDB;
GO

/* ---------------------------------------------------------------------
   1. VIEWS  (SRS 5.7 / FR-60)
   Only ACTIVE payments are counted; reversed payments are excluded.
   --------------------------------------------------------------------- */
CREATE OR ALTER VIEW dbo.vw_TreatmentPaymentSummary AS
SELECT
    t.TreatmentID,
    t.PatientID,
    p.PatientCode,
    p.FullName AS PatientName,
    tt.TypeName,
    t.TreatmentStatus,
    t.AgreedAmount,
    ISNULL(pay.TotalPaid, 0) AS TotalPaid,
    t.AgreedAmount - ISNULL(pay.TotalPaid, 0) AS RemainingBalance,
    CASE
        WHEN ISNULL(pay.TotalPaid, 0) = 0 THEN 'Unpaid'
        WHEN ISNULL(pay.TotalPaid, 0) >= t.AgreedAmount THEN 'Fully Paid'
        ELSE 'Partially Paid'
    END AS PaymentStatus                         -- FR-33 / BR-07..09
FROM dbo.Treatments t
INNER JOIN dbo.Patients p ON t.PatientID = p.PatientID
INNER JOIN dbo.TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
LEFT JOIN (
    SELECT TreatmentID, SUM(Amount) AS TotalPaid
    FROM dbo.Payments
    WHERE PaymentStatus = 'Active'
    GROUP BY TreatmentID
) pay ON t.TreatmentID = pay.TreatmentID;
GO

CREATE OR ALTER VIEW dbo.vw_PatientOutstanding AS
SELECT
    PatientID, PatientCode, PatientName,
    SUM(AgreedAmount)     AS TotalAgreed,
    SUM(TotalPaid)        AS TotalPaid,
    SUM(RemainingBalance) AS TotalOutstanding
FROM dbo.vw_TreatmentPaymentSummary
WHERE TreatmentStatus <> 'Cancelled'
GROUP BY PatientID, PatientCode, PatientName
HAVING SUM(RemainingBalance) > 0;
GO

CREATE OR ALTER VIEW dbo.vw_MonthlyCollection AS
SELECT
    YEAR(PaymentDate)  AS PaymentYear,
    MONTH(PaymentDate) AS PaymentMonth,
    COUNT(*)           AS PaymentCount,
    SUM(Amount)        AS TotalCollected
FROM dbo.Payments
WHERE PaymentStatus = 'Active'
GROUP BY YEAR(PaymentDate), MONTH(PaymentDate);
GO

CREATE OR ALTER VIEW dbo.vw_PatientTreatmentSummary AS
SELECT
    p.PatientID, p.PatientCode, p.FullName AS PatientName, p.IsActive,
    COUNT(t.TreatmentID)                         AS TotalTreatments,
    SUM(CASE WHEN t.TreatmentStatus = 'Ongoing'   THEN 1 ELSE 0 END) AS OngoingTreatments,
    SUM(CASE WHEN t.TreatmentStatus = 'Completed' THEN 1 ELSE 0 END) AS CompletedTreatments,
    ISNULL(SUM(t.AgreedAmount), 0)               AS TotalAgreed
FROM dbo.Patients p
LEFT JOIN dbo.Treatments t ON p.PatientID = t.PatientID
GROUP BY p.PatientID, p.PatientCode, p.FullName, p.IsActive;
GO

SELECT * FROM dbo.vw_TreatmentPaymentSummary;
SELECT * FROM dbo.vw_PatientOutstanding;
GO

/* ---------------------------------------------------------------------
   2. CTE queries  (SRS 5.8)
   --------------------------------------------------------------------- */
-- Patients with outstanding balances, largest first
WITH PaidPerTreatment AS (
    SELECT TreatmentID, SUM(Amount) AS TotalPaid
    FROM dbo.Payments WHERE PaymentStatus = 'Active'
    GROUP BY TreatmentID
),
Balances AS (
    SELECT t.PatientID, t.AgreedAmount - ISNULL(p.TotalPaid, 0) AS Remaining
    FROM dbo.Treatments t
    LEFT JOIN PaidPerTreatment p ON t.TreatmentID = p.TreatmentID
    WHERE t.TreatmentStatus <> 'Cancelled'
)
SELECT pt.PatientCode, pt.FullName, SUM(b.Remaining) AS TotalOutstanding
FROM Balances b
INNER JOIN dbo.Patients pt ON b.PatientID = pt.PatientID
GROUP BY pt.PatientCode, pt.FullName
HAVING SUM(b.Remaining) > 0
ORDER BY TotalOutstanding DESC;
GO

/* ---------------------------------------------------------------------
   3. WINDOW FUNCTIONS  (SRS 5.9)
   --------------------------------------------------------------------- */
-- 3a. Running total of daily collections
WITH Daily AS (
    SELECT CAST(PaymentDate AS DATE) AS PayDay, SUM(Amount) AS DayTotal
    FROM dbo.Payments WHERE PaymentStatus = 'Active'
    GROUP BY CAST(PaymentDate AS DATE)
)
SELECT PayDay, DayTotal,
       SUM(DayTotal) OVER (ORDER BY PayDay
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS RunningTotal
FROM Daily
ORDER BY PayDay;
GO

-- 3b. Month-over-month comparison with LAG()
WITH Monthly AS (
    SELECT PaymentYear, PaymentMonth, TotalCollected FROM dbo.vw_MonthlyCollection
)
SELECT PaymentYear, PaymentMonth, TotalCollected,
       LAG(TotalCollected) OVER (ORDER BY PaymentYear, PaymentMonth) AS PreviousMonth,
       TotalCollected - LAG(TotalCollected) OVER (ORDER BY PaymentYear, PaymentMonth) AS Change
FROM Monthly
ORDER BY PaymentYear, PaymentMonth;
GO

-- 3c. Rank treatment types by collection
SELECT tt.TypeName,
       SUM(p.Amount) AS Collected,
       RANK() OVER (ORDER BY SUM(p.Amount) DESC) AS CollectionRank
FROM dbo.Payments p
INNER JOIN dbo.Treatments t ON p.TreatmentID = t.TreatmentID
INNER JOIN dbo.TreatmentTypes tt ON t.TreatmentTypeID = tt.TreatmentTypeID
WHERE p.PaymentStatus = 'Active'
GROUP BY tt.TypeName;
GO

-- 3d. Cumulative payments per patient
SELECT pt.PatientCode, pt.FullName, p.PaymentDate, p.Amount,
       SUM(p.Amount) OVER (PARTITION BY pt.PatientID
           ORDER BY p.PaymentDate, p.PaymentID) AS CumulativePaid
FROM dbo.Payments p
INNER JOIN dbo.Treatments t ON p.TreatmentID = t.TreatmentID
INNER JOIN dbo.Patients pt ON t.PatientID = pt.PatientID
WHERE p.PaymentStatus = 'Active'
ORDER BY pt.PatientID, p.PaymentDate;
GO

/* ---------------------------------------------------------------------
   4. ACID TRANSACTION  (SRS 5.4)
   Stored procedure: either the whole payment is saved, or nothing is.
   UPDLOCK + HOLDLOCK stops two concurrent payments over-paying a treatment.
   --------------------------------------------------------------------- */
CREATE OR ALTER PROCEDURE dbo.sp_RecordPayment
    @TreatmentID INT,
    @ScheduleID INT = NULL,
    @RecordedByUserID INT,
    @Amount DECIMAL(12,2),
    @PaymentMethod VARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;                      -- any error rolls everything back

    BEGIN TRANSACTION;

    DECLARE @Agreed DECIMAL(12,2), @Paid DECIMAL(12,2);

    SELECT @Agreed = AgreedAmount
    FROM dbo.Treatments WITH (UPDLOCK, HOLDLOCK)
    WHERE TreatmentID = @TreatmentID AND TreatmentStatus <> 'Cancelled';

    IF @Agreed IS NULL
        THROW 50001, 'Treatment not found or cancelled.', 1;

    SELECT @Paid = ISNULL(SUM(Amount), 0)
    FROM dbo.Payments
    WHERE TreatmentID = @TreatmentID AND PaymentStatus = 'Active';

    IF @Paid + @Amount > @Agreed
        THROW 50004, 'Payment exceeds the remaining treatment balance.', 1;

    INSERT INTO dbo.Payments
        (TreatmentID, ScheduleID, RecordedByUserID, Amount, PaymentMethod, PaymentStatus)
    VALUES
        (@TreatmentID, @ScheduleID, @RecordedByUserID, @Amount, @PaymentMethod, 'Active');

    COMMIT TRANSACTION;
END;
GO

/* ---------------------------------------------------------------------
   5. INDEXES & QUERY ANALYSIS  (SRS 5.6 / 5.10)
   --------------------------------------------------------------------- */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Patients_Phone')
    CREATE INDEX IX_Patients_Phone ON dbo.Patients(Phone);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Payments_Status_Treatment')
    CREATE INDEX IX_Payments_Status_Treatment
        ON dbo.Payments(PaymentStatus, TreatmentID) INCLUDE (Amount, PaymentDate);
GO

-- Compare execution before/after indexes (view the Messages + Actual Execution Plan tabs)
SET STATISTICS IO ON;
SET STATISTICS TIME ON;

SELECT TreatmentID, SUM(Amount) AS TotalPaid
FROM dbo.Payments
WHERE PaymentStatus = 'Active'
GROUP BY TreatmentID;

SET STATISTICS IO OFF;
SET STATISTICS TIME OFF;
GO

/* ---------------------------------------------------------------------
   6. BACKUP & RECOVERY  (SRS 4.9 / FR-56, FR-57)
   Change the path to a folder that exists on your machine.
   --------------------------------------------------------------------- */
-- Full backup
-- BACKUP DATABASE DentalClinicDB
-- TO DISK = 'C:\DentaFlowBackups\DentalClinicDB_Full.bak'
-- WITH INIT, CHECKSUM, NAME = 'DentalClinicDB Full Backup';

-- Verify the backup file
-- RESTORE VERIFYONLY FROM DISK = 'C:\DentaFlowBackups\DentalClinicDB_Full.bak' WITH CHECKSUM;

-- Restore (run from master, not from DentalClinicDB)
-- USE master;
-- ALTER DATABASE DentalClinicDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
-- RESTORE DATABASE DentalClinicDB
-- FROM DISK = 'C:\DentaFlowBackups\DentalClinicDB_Full.bak' WITH REPLACE;
-- ALTER DATABASE DentalClinicDB SET MULTI_USER;
GO

/* ---------------------------------------------------------------------
   7. AUDIT LOG PROTECTION  (FR-55)
   Prevents anyone from editing or deleting audit records via SQL.
   --------------------------------------------------------------------- */
CREATE OR ALTER TRIGGER dbo.trg_ActivityLogs_Protect
ON dbo.ActivityLogs
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    RAISERROR('Audit log records cannot be modified or deleted.', 16, 1);
    ROLLBACK TRANSACTION;
END;
GO
------------------------------------------------------

SELECT name, compatibility_level FROM sys.databases WHERE name = 'DentalClinicDB';

SELECT FullName, PasswordHash FROM dbo.Users;