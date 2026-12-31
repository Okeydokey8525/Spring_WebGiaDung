DROP INDEX UX_staff_mail_order_recipient ON dbo.staff_security_mail;

ALTER TABLE dbo.staff_security_mail ALTER COLUMN user_id BIGINT NULL;
ALTER TABLE dbo.staff_security_mail ADD CONSTRAINT CK_staff_mail_account_required
    CHECK (user_id IS NOT NULL OR event_kind = 'ORDER_PLACED');

CREATE UNIQUE INDEX UX_staff_mail_order_recipient ON dbo.staff_security_mail(order_id, user_id)
    WHERE order_id IS NOT NULL;
