SELECT
    u.UserID,
    u.FullName,
    u.Email,
    r.[Role Name] AS RoleName,
    u.IsActive,
    u.CreatedAt
FROM dbo.Users u
INNER JOIN dbo.Roles r
    ON u.RoleID = r.RoleID;

    -----------------------
SELECT DB_NAME() AS CurrentDatabase;

SELECT
    TABLE_CATALOG,
    TABLE_SCHEMA,
    TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_NAME IN ('Users', 'Roles', 'Staff', 'Expenses');

---------------------------------\

USE DentalClinicDB;

SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'Staff'
ORDER BY ORDINAL_POSITION;

-------------------------------
SELECT
    SUM(Amount) AS TotalRevenue
FROM dbo.Payments
WHERE PaymentStatus = 'Active';
--------------------------------------

SELECT SUM(Amount) AS TotalExpenses
FROM dbo.Expenses;

-----------------------------

SELECT
    (SELECT ISNULL(SUM(Amount), 0)
     FROM dbo.Payments
     WHERE PaymentStatus = 'Active')
    -
    (SELECT ISNULL(SUM(Amount), 0)
     FROM dbo.Expenses) AS NetIncome;

-----------------------------------------
--SELECT Status, COUNT(*) AS TotalTreatments
--FROM dbo.Treatments
--GROUP BY Status;

------------------------------------------

SELECT
    YEAR(PaymentDate) AS PaymentYear,
    MONTH(PaymentDate) AS PaymentMonth,
    SUM(Amount) AS MonthlyRevenue
FROM dbo.Payments
WHERE PaymentStatus = 'Active'
GROUP BY YEAR(PaymentDate), MONTH(PaymentDate)
ORDER BY PaymentYear, PaymentMonth;

------------------------------------