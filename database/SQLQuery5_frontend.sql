USE DentalClinicDB;
GO

SELECT
    COALESCE(
        MAX(TRY_CONVERT(BIGINT, SUBSTRING(PatientCode, 5, 16))),
        0
    ) + 1 AS NextPatientNumber
FROM Patients
WHERE PatientCode LIKE 'PAT-%';
GO

---------------------------------------------------------

CREATE SEQUENCE dbo.PatientCodeSequence
AS BIGINT
START WITH 3
INCREMENT BY 1;
GO
------------------------------------


SELECT NEXT VALUE FOR dbo.PatientCodeSequence AS NextNumber;
GO

--------------------------------------------

USE DentalClinicDB;
GO

SELECT
    PatientID,
    PatientCode,
    FullName,
    Gender,
    Phone,
    Email,
    Address,
    IsActive
FROM Patients
ORDER BY PatientID DESC;
GO

---------------------------------