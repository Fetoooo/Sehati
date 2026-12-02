SET NOCOUNT ON;

-- 1. Verify EF Core migrations history exists and includes all expected migrations
IF OBJECT_ID(N'[dbo].[__EFMigrationsHistory]', N'U') IS NULL
BEGIN
    THROW 50001, 'Verification failed: __EFMigrationsHistory table is missing.', 1;
END;

DECLARE @ExpectedMigrations TABLE (MigrationId nvarchar(150) NOT NULL);
INSERT INTO @ExpectedMigrations (MigrationId)
VALUES
    (N'20261102200538_InitialCreate'),
    (N'20261103104611_AddRefreshTokenToUser');

IF EXISTS (
    SELECT 1
    FROM @ExpectedMigrations e
    LEFT JOIN [dbo].[__EFMigrationsHistory] h ON h.[MigrationId] = e.[MigrationId]
    WHERE h.[MigrationId] IS NULL
)
BEGIN
    THROW 50002, 'Verification failed: one or more expected EF Core migrations are missing from __EFMigrationsHistory.', 1;
END;

-- 2. Verify all 23 domain tables exist
DECLARE @ExpectedTables TABLE (TableName sysname NOT NULL);
INSERT INTO @ExpectedTables (TableName)
VALUES
    (N'AccessPermissions'),
    (N'Allergies'),
    (N'Appointments'),
    (N'AuditLogs'),
    (N'ClinicDoctors'),
    (N'Clinics'),
    (N'Diagnoses'),
    (N'Doctors'),
    (N'EmergencyProfiles'),
    (N'FollowUps'),
    (N'MedicalRecords'),
    (N'Medications'),
    (N'Notifications'),
    (N'Patients'),
    (N'PrescriptionItems'),
    (N'Prescriptions'),
    (N'Receptionists'),
    (N'Roles'),
    (N'Scans'),
    (N'Tests'),
    (N'Treatments'),
    (N'Users'),
    (N'Visits');

IF EXISTS (
    SELECT 1
    FROM @ExpectedTables e
    LEFT JOIN INFORMATION_SCHEMA.TABLES t
        ON t.TABLE_SCHEMA = N'dbo' AND t.TABLE_NAME = e.TableName
    WHERE t.TABLE_NAME IS NULL
)
BEGIN
    THROW 50003, 'Verification failed: one or more expected dbo tables are missing.', 1;
END;

-- 3. Verify RefreshToken columns exist on Users
IF COL_LENGTH(N'dbo.Users', N'RefreshToken') IS NULL
   OR COL_LENGTH(N'dbo.Users', N'RefreshTokenExpiryTime') IS NULL
BEGIN
    THROW 50004, 'Verification failed: RefreshToken columns are missing from dbo.Users.', 1;
END;

-- 4. Verify all 5 core roles are seeded
DECLARE @ExpectedRoles TABLE (RoleName nvarchar(50) NOT NULL);
INSERT INTO @ExpectedRoles (RoleName)
VALUES
    (N'Patient'),
    (N'Doctor'),
    (N'Receptionist'),
    (N'ClinicAdmin'),
    (N'SystemAdmin');

IF EXISTS (
    SELECT 1
    FROM @ExpectedRoles e
    LEFT JOIN [dbo].[Roles] r ON r.[RoleName] = e.[RoleName]
    WHERE r.[RoleName] IS NULL
)
BEGIN
    THROW 50005, 'Verification failed: one or more seeded roles are missing from dbo.Roles.', 1;
END;

SELECT
    (SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = N'dbo' AND TABLE_NAME <> N'__EFMigrationsHistory') AS ApplicationTableCount,
    (SELECT COUNT(*) FROM [dbo].[__EFMigrationsHistory]) AS AppliedMigrationCount,
    (SELECT COUNT(*) FROM [dbo].[Roles]) AS SeededRoleCount;

SELECT [MigrationId], [ProductVersion]
FROM [dbo].[__EFMigrationsHistory]
ORDER BY [MigrationId];
GO
