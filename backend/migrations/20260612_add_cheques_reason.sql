-- Add Cheques.reason column required by backend CRUD logic
IF COL_LENGTH('Cheques', 'reason') IS NULL
BEGIN
    ALTER TABLE Cheques
    ADD reason NVARCHAR(255) NULL;
END
GO

