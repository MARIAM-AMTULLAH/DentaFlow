USE DentalClinicDB;
GO

-- First inspect the existing account
SELECT UserID, FullName, Email, IsActive, RoleID
FROM dbo.Users;
GO

UPDATE dbo.Users
SET IsActive = 1
WHERE UserID = 1;
GO
-----------------------

USE DentalClinicDB;

SELECT
    UserID,
    FullName,
    Email,
    RoleID,
    IsActive
FROM dbo.Users;

----------------------------

SELECT
    TABLE_NAME,
    COLUMN_NAME,
    DATA_TYPE,
    CHARACTER_MAXIMUM_LENGTH,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN ('Expenses', 'Staff', 'Users')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
------------------------------------------

USE DentalClinicDB;

SELECT * FROM dbo.Roles;
------------------------------------------

USE DentalClinicDB;

INSERT INTO dbo.Users
    (RoleID, FullName, Email, PasswordHash, IsActive)
VALUES
    (1, 'Your Full Name', 'your-email@example.com',
     'TEMP_HASH_UPDATE_BEFORE_AUTH', 1);

     ---------------------------------------------
SELECT
    UserID,
    FullName,
    Email,
    RoleID,
    IsActive
FROM dbo.Users;
---------------------------------

USE DentalClinicDB;

INSERT INTO dbo.Users
    (RoleID, FullName, Email, PasswordHash, IsActive)
VALUES
    (1, 'System Administrator',
     'admin@dentaflow.com',
     '$2b$10$6MtomFj/YhIvT0jUfoVC.uFOAhYmE510m4AVoiu0BPRtEDg6cm9O.',
     1);

-------------------------------------------------------------------------

SELECT
    UserID,
    RoleID,
    FullName,
    Email,
    IsActive
FROM dbo.Users;