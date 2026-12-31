ALTER TABLE dbo.staff_security_mail DROP CONSTRAINT CK_staff_mail_event, CK_staff_mail_account_required;

ALTER TABLE dbo.staff_security_mail ADD CONSTRAINT CK_staff_mail_event CHECK (
    (order_id IS NULL AND order_number IS NULL AND reset_id IS NULL AND user_id IS NOT NULL
        AND event_kind IN ('BACKUP_USED', 'TEST_ALERT')) OR
    (order_id IS NULL AND order_number IS NULL AND reset_id IS NOT NULL AND user_id IS NOT NULL
        AND event_kind IN ('RESET_ISSUED', 'RESET_COMPLETED')) OR
    (order_id IS NOT NULL AND order_number IS NOT NULL AND reset_id IS NULL AND event_kind = 'ORDER_PLACED') OR
    (order_id IS NOT NULL AND order_number IS NOT NULL AND reset_id IS NULL AND user_id IS NULL
        AND event_kind = 'ORDER_RECEIVED')
);

DROP INDEX UX_staff_mail_order_recipient ON dbo.staff_security_mail;
CREATE UNIQUE INDEX UX_staff_mail_order_recipient ON dbo.staff_security_mail(order_id, event_kind, user_id)
    WHERE order_id IS NOT NULL;
