USE DentalClinicDB;
GO

-- Get the complete allowed PaymentStatus and PaymentMethod values
SELECT
    name AS ConstraintName,
    definition AS FullDefinition
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.Payments');

-- Find existing users who can be selected as the payment recorder
SELECT
    UserID,
    FullName,
    RoleID,
    IsActive
FROM dbo.Users
ORDER BY UserID;
GO

---------------------------------------------

USE DentalClinicDB;
GO

-- Check whether users exist
SELECT COUNT(*) AS TotalUsers
FROM dbo.Users;

-- Inspect Users table structure
EXEC sp_help 'dbo.Users';

-- Check available roles
SELECT * FROM dbo.Roles;
GO
----------------------------------------

USE DentalClinicDB;
GO

-- 1. Get the actual existing user ID
SELECT
    UserID,
    FullName,
    Email,
    IsActive
FROM dbo.Users;

-- 2. Display the complete payment constraints
SELECT
    name,
    definition
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.Payments')
  AND name IN ('CK_Payments_Status', 'CK_Payments_Method');
GO

-----------------------------------------------------------------

USE DentalClinicDB;
GO

SELECT
    UserID,
    CONCAT('[', FullName, ']') AS FullName,
    CONCAT('[', Email, ']') AS Email,
    IsActive,
    CASE
        WHEN IsActive = 1 THEN 'Active'
        WHEN IsActive = 0 THEN 'Inactive'
        ELSE 'NULL'
    END AS AccountStatus
FROM dbo.Users;
GO

SELECT
    name,
    CONVERT(NVARCHAR(MAX), definition) AS FullConstraint
FROM sys.check_constraints
WHERE parent_object_id = OBJECT_ID('dbo.Payments');
GO


--------------------------------------------------