
USE DentalClinicDB;
GO

-- 1. Roles
CREATE TABLE Roles (
    RoleID INT IDENTITY(1,1) PRIMARY KEY,
    RoleName VARCHAR(50) NOT NULL UNIQUE,
    Description VARCHAR(250)
);
GO

-- 2. Users
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    RoleID INT NOT NULL,
    FullName VARCHAR(100) NOT NULL,
    Email VARCHAR(150) NOT NULL UNIQUE,
    PasswordHash VARCHAR(255) NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_Users_Roles
        FOREIGN KEY (RoleID) REFERENCES Roles(RoleID)
);
GO

-- 3. Staff
CREATE TABLE Staff (
    StaffID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NULL,
    FullName VARCHAR(100) NOT NULL,
    JobTitle VARCHAR(60) NOT NULL,
    Phone VARCHAR(20),
    JoiningDate DATE,
    IsActive BIT NOT NULL DEFAULT 1,

    CONSTRAINT FK_Staff_Users
        FOREIGN KEY (UserID) REFERENCES Users(UserID)
);
GO

-- 4. Patients
CREATE TABLE Patients (
    PatientID INT IDENTITY(1,1) PRIMARY KEY,
    PatientCode VARCHAR(20) NOT NULL UNIQUE,
    FullName VARCHAR(100) NOT NULL,
    Gender VARCHAR(20),
    DateOfBirth DATE,
    Phone VARCHAR(20),
    Email VARCHAR(150),
    Address VARCHAR(300),
    RegistrationDate DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    IsActive BIT NOT NULL DEFAULT 1
);
GO

-- 5. Treatment Types
CREATE TABLE TreatmentTypes (
    TreatmentTypeID INT IDENTITY(1,1) PRIMARY KEY,
    TypeName VARCHAR(100) NOT NULL UNIQUE,
    Description VARCHAR(300)
);
GO

-- 6. Treatments
CREATE TABLE Treatments (
    TreatmentID INT IDENTITY(1,1) PRIMARY KEY,
    PatientID INT NOT NULL,
    TreatmentTypeID INT NOT NULL,
    DentistID INT NULL,
    Description VARCHAR(500),
    AgreedAmount DECIMAL(12,2) NOT NULL,
    StartDate DATE NOT NULL,
    EndDate DATE NULL,
    TreatmentStatus VARCHAR(30) NOT NULL DEFAULT 'Ongoing',

    CONSTRAINT CK_Treatments_AgreedAmount
        CHECK (AgreedAmount >= 0),

    CONSTRAINT CK_Treatments_Status
        CHECK (TreatmentStatus IN ('Ongoing', 'Completed', 'Cancelled')),

    CONSTRAINT FK_Treatments_Patients
        FOREIGN KEY (PatientID) REFERENCES Patients(PatientID),

    CONSTRAINT FK_Treatments_TreatmentTypes
        FOREIGN KEY (TreatmentTypeID)
        REFERENCES TreatmentTypes(TreatmentTypeID),

    CONSTRAINT FK_Treatments_Staff
        FOREIGN KEY (DentistID) REFERENCES Staff(StaffID)
);
GO

-- 7. Installment Schedules
CREATE TABLE InstallmentSchedules (
    ScheduleID INT IDENTITY(1,1) PRIMARY KEY,
    TreatmentID INT NOT NULL,
    DueDate DATE NOT NULL,
    DueAmount DECIMAL(12,2) NOT NULL,
    Notes VARCHAR(250),

    CONSTRAINT CK_Schedule_DueAmount
        CHECK (DueAmount > 0),

    CONSTRAINT FK_Schedule_Treatments
        FOREIGN KEY (TreatmentID)
        REFERENCES Treatments(TreatmentID)
);
GO

-- 8. Payments
CREATE TABLE Payments (
    PaymentID INT IDENTITY(1,1) PRIMARY KEY,
    TreatmentID INT NOT NULL,
    ScheduleID INT NULL,
    RecordedByUserID INT NOT NULL,
    Amount DECIMAL(12,2) NOT NULL,
    PaymentDate DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    PaymentMethod VARCHAR(30) NOT NULL,
    PaymentStatus VARCHAR(20) NOT NULL DEFAULT 'Active',
    ReversalReason VARCHAR(300) NULL,
    ReversedAt DATETIME2 NULL,

    CONSTRAINT CK_Payments_Amount
        CHECK (Amount > 0),

    CONSTRAINT CK_Payments_Method
        CHECK (PaymentMethod IN ('Cash', 'Card', 'Bank Transfer', 'Other')),

    CONSTRAINT CK_Payments_Status
        CHECK (PaymentStatus IN ('Active', 'Reversed')),

    CONSTRAINT FK_Payments_Treatments
        FOREIGN KEY (TreatmentID)
        REFERENCES Treatments(TreatmentID),

    CONSTRAINT FK_Payments_Schedules
        FOREIGN KEY (ScheduleID)
        REFERENCES InstallmentSchedules(ScheduleID),

    CONSTRAINT FK_Payments_Users
        FOREIGN KEY (RecordedByUserID)
        REFERENCES Users(UserID)
);
GO

-- 9. Expenses
CREATE TABLE Expenses (
    ExpenseID INT IDENTITY(1,1) PRIMARY KEY,
    RecordedByUserID INT NOT NULL,
    ExpenseTitle VARCHAR(150) NOT NULL,
    Category VARCHAR(80),
    Amount DECIMAL(12,2) NOT NULL,
    ExpenseDate DATE NOT NULL,
    Description VARCHAR(300),

    CONSTRAINT CK_Expenses_Amount
        CHECK (Amount > 0),

    CONSTRAINT FK_Expenses_Users
        FOREIGN KEY (RecordedByUserID)
        REFERENCES Users(UserID)
);
GO

-- 10. Activity Logs
CREATE TABLE ActivityLogs (
    LogID BIGINT IDENTITY(1,1) PRIMARY KEY,
    UserID INT NULL,
    Action VARCHAR(100) NOT NULL,
    EntityName VARCHAR(100),
    EntityID INT NULL,
    Details VARCHAR(500),
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME(),

    CONSTRAINT FK_ActivityLogs_Users
        FOREIGN KEY (UserID) REFERENCES Users(UserID)
);
GO


---------------------------------------

USE DentalClinicDB;
GO

SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE'
ORDER BY TABLE_NAME;

-----------------------------------------

USE DentalClinicDB;
GO

INSERT INTO Roles (RoleName, Description)
VALUES
('Administrator', 'Complete system management'),
('Receptionist', 'Patient and payment management'),
('Dentist', 'Treatment and patient care management');
GO

INSERT INTO TreatmentTypes (TypeName, Description)
VALUES
('Braces', 'Orthodontic treatment'),
('General Dental', 'General dental treatment'),
('Cleaning', 'Dental cleaning'),
('Other', 'Other dental procedures');
GO

-------------------------------------------------------------


SELECT * FROM Roles;
SELECT * FROM TreatmentTypes;

--------------------------------

CREATE INDEX IX_Patients_FullName
ON Patients(FullName);
GO

CREATE INDEX IX_Treatments_PatientID
ON Treatments(PatientID);
GO

CREATE INDEX IX_Payments_TreatmentID
ON Payments(TreatmentID);
GO

CREATE INDEX IX_Payments_PaymentDate
ON Payments(PaymentDate);
GO

CREATE INDEX IX_Schedules_DueDate
ON InstallmentSchedules(DueDate);
GO

-------------------------------relationships of tables below

USE DentalClinicDB;
GO

SELECT
    fk.name AS ForeignKeyName,
    OBJECT_NAME(fk.parent_object_id) AS ChildTable,
    OBJECT_NAME(fk.referenced_object_id) AS ParentTable
FROM sys.foreign_keys fk
ORDER BY ChildTable;
