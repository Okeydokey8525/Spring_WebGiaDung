ALTER TABLE dbo.user_accounts ADD mfa_secret VARBINARY(64) NULL, mfa_last_step BIGINT NULL;
GO

ALTER TABLE dbo.user_accounts ADD CONSTRAINT CK_user_accounts_mfa
    CHECK ((mfa_secret IS NULL AND mfa_last_step IS NULL)
        OR (mfa_secret IS NOT NULL AND mfa_last_step IS NOT NULL AND role IN ('ADMIN', 'STAFF')));

CREATE TABLE dbo.staff_mfa_recovery (
    user_id BIGINT NOT NULL REFERENCES dbo.user_accounts(id) ON DELETE CASCADE,
    code_digest BINARY(32) NOT NULL,
    CONSTRAINT PK_staff_mfa_recovery PRIMARY KEY (user_id, code_digest)
);
