
USE DentalClinicDB;
GO

-- 1. Check Payments table columns
EXEC sp_help 'dbo.Payments';
GO

-- 2. Check payment table constraints and defaults
SELECT
    c.name AS ConstraintName,
    c.definition AS Definition
FROM sys.check_constraints c
WHERE c.parent_object_id = OBJECT_ID('dbo.Payments');

SELECT
    dc.name AS DefaultConstraint,
    col.name AS ColumnName,
    dc.definition AS DefaultValue
FROM sys.default_constraints dc
INNER JOIN sys.columns col
    ON dc.parent_object_id = col.object_id
    AND dc.parent_column_id = col.column_id
WHERE dc.parent_object_id = OBJECT_ID('dbo.Payments');
GO

-- 3. Check existing payment records
SELECT *
FROM dbo.Payments
ORDER BY PaymentID DESC;
GO

-- 4. Check foreign keys
SELECT
    fk.name AS ForeignKeyName,
    OBJECT_NAME(fk.parent_object_id) AS TableName,
    COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS ColumnName,
    OBJECT_NAME(fk.referenced_object_id) AS ReferencedTable,
    COL_NAME(fkc.referenced_object_id, fkc.referenced_column_id) AS ReferencedColumn
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fkc
    ON fk.object_id = fkc.constraint_object_id
WHERE fk.parent_object_id = OBJECT_ID('dbo.Payments');
GO
