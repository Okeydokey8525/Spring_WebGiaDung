CREATE TABLE dbo.staff_mfa_reset (
    id BIGINT IDENTITY(1, 1) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES dbo.user_accounts(id),
    credentials_version INT NOT NULL,
    code_digest BINARY(32) NOT NULL,
    case_ref VARCHAR(64) NOT NULL,
    verifier_ref VARCHAR(64) NOT NULL,
    verification_method VARCHAR(12) NOT NULL CHECK (verification_method IN ('IN_PERSON', 'LIVE_VIDEO')),
    issued_by SYSNAME NOT NULL,
    issued_at DATETIME2 NOT NULL,
    expires_at DATETIME2 NOT NULL,
    revoked_at DATETIME2 NULL,
    completed_at DATETIME2 NULL,
    CHECK (revoked_at IS NULL OR completed_at IS NULL)
);

CREATE INDEX IX_staff_mfa_reset_user_id ON dbo.staff_mfa_reset(user_id, id DESC);
GO

CREATE PROCEDURE dbo.issue_staff_mfa_reset
    @email NVARCHAR(320),
    @case_ref VARCHAR(64),
    @verifier_ref VARCHAR(64),
    @verification_method VARCHAR(12)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF ISNULL(IS_SRVROLEMEMBER(N'sysadmin'), 0) <> 1 AND ISNULL(IS_ROLEMEMBER(N'db_owner'), 0) <> 1
        THROW 51020, 'Only the database operator can issue an approved MFA reset.', 1;

    IF @verification_method IS NULL OR @verification_method COLLATE Latin1_General_100_BIN2 NOT IN ('IN_PERSON', 'LIVE_VIDEO')
        OR ISNULL(@case_ref, '') = '' OR @case_ref COLLATE Latin1_General_100_BIN2 LIKE '%[^a-zA-Z0-9_-]%'
        OR ISNULL(@verifier_ref, '') = '' OR @verifier_ref COLLATE Latin1_General_100_BIN2 LIKE '%[^a-zA-Z0-9_-]%'
        THROW 51021, 'A verification method, case reference and verifier reference are required.', 1;

    DECLARE @user_id BIGINT, @version INT;
    BEGIN TRANSACTION;
    SELECT @user_id = id, @version = credentials_version
    FROM dbo.user_accounts WITH (UPDLOCK, HOLDLOCK)
    WHERE email = LOWER(LTRIM(RTRIM(@email))) AND is_active = 1 AND must_change_password = 0
        AND role IN ('ADMIN', 'STAFF') AND mfa_secret IS NOT NULL;

    IF @user_id IS NULL
        THROW 51022, 'Account must be active, use MFA and have a permanent password.', 1;

    DECLARE @now DATETIME2 = SYSUTCDATETIME();
    DECLARE @code VARCHAR(48) = CONVERT(VARCHAR(48), CRYPT_GEN_RANDOM(24), 2);
    UPDATE dbo.staff_mfa_reset SET revoked_at = @now
    WHERE user_id = @user_id AND completed_at IS NULL AND revoked_at IS NULL AND expires_at > @now;

    UPDATE dbo.user_accounts SET credentials_version = @version + 1, updated_at = @now WHERE id = @user_id;
    INSERT INTO dbo.staff_mfa_reset (user_id, credentials_version, code_digest, case_ref, verifier_ref,
        verification_method, issued_by, issued_at, expires_at)
    VALUES (@user_id, @version + 1, HASHBYTES('SHA2_256', @code), @case_ref, @verifier_ref,
        @verification_method, ORIGINAL_LOGIN(), @now, DATEADD(MINUTE, 15, @now));

    COMMIT TRANSACTION;
    SELECT @code AS setup_code;
END;
