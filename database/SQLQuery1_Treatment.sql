USE DentalClinicDB;
GO

-- 1. Check Treatments table columns
EXEC sp_help 'dbo.Treatments';

-- 2. Check TreatmentTypes table columns
EXEC sp_help 'dbo.TreatmentTypes';

-- 3. Check relationships and foreign keys
SELECT
    fk.name AS ForeignKeyName,
    OBJECT_NAME(fk.parent_object_id) AS TableName,
    COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS ColumnName,
    OBJECT_NAME(fk.referenced_object_id) AS ReferencedTable,
    COL_NAME(fkc.referenced_object_id, fkc.referenced_column_id)
        AS ReferencedColumn
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fkc
    ON fk.object_id = fkc.constraint_object_id
WHERE OBJECT_NAME(fk.parent_object_id) IN
    ('Treatments', 'TreatmentTypes');

-- 4. Check existing treatment records
SELECT * FROM dbo.Treatments;

-- 5. Check available treatment types
SELECT * FROM dbo.TreatmentTypes;
GO