CREATE TABLE dbo.staff_security_email (
    user_id BIGINT PRIMARY KEY REFERENCES dbo.user_accounts(id) ON DELETE CASCADE,
    email NVARCHAR(320) NOT NULL,
    verified_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.staff_security_mail (
    id BIGINT IDENTITY(1, 1) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES dbo.user_accounts(id),
    reset_id BIGINT NULL REFERENCES dbo.staff_mfa_reset(id),
    recipient NVARCHAR(320) NOT NULL,
    event_kind VARCHAR(20) NOT NULL,
    occurred_at DATETIME2 NOT NULL,
    available_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    attempts INT NOT NULL DEFAULT 0,
    lease_id UNIQUEIDENTIFIER NULL,
    lease_until DATETIME2 NULL,
    sent_at DATETIME2 NULL,
    CHECK ((reset_id IS NULL AND event_kind = 'BACKUP_USED') OR
           (reset_id IS NOT NULL AND event_kind IN ('RESET_ISSUED', 'RESET_COMPLETED')))
);

CREATE UNIQUE INDEX UX_staff_security_mail_reset_event ON dbo.staff_security_mail(reset_id, event_kind)
    WHERE reset_id IS NOT NULL;
CREATE INDEX IX_staff_security_mail_pending ON dbo.staff_security_mail(available_at, id)
    INCLUDE (lease_until, sent_at) WHERE sent_at IS NULL;
GO

CREATE TRIGGER dbo.TR_staff_mfa_reset_security_mail ON dbo.staff_mfa_reset AFTER INSERT, UPDATE AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.staff_security_mail (user_id, reset_id, recipient, event_kind, occurred_at)
    SELECT i.user_id, i.id, v.email, event.kind, event.occurred_at
    FROM inserted AS i
    LEFT JOIN deleted AS d ON d.id = i.id
    JOIN dbo.user_accounts AS u ON u.id = i.user_id
    JOIN dbo.staff_security_email AS v ON v.user_id = u.id AND v.email = u.email
    CROSS APPLY (VALUES
        ('RESET_ISSUED', CASE WHEN d.id IS NULL THEN i.issued_at END),
        ('RESET_COMPLETED', CASE WHEN d.completed_at IS NULL THEN i.completed_at END)
    ) AS event(kind, occurred_at)
    WHERE event.occurred_at IS NOT NULL;
END;
