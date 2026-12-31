ALTER TABLE dbo.staff_security_mail ADD order_id BIGINT NULL REFERENCES dbo.orders(id), order_number VARCHAR(32) NULL;
GO

DECLARE @old_check SYSNAME = (
    SELECT name FROM sys.check_constraints
    WHERE parent_object_id = OBJECT_ID(N'dbo.staff_security_mail') AND definition LIKE '%RESET_ISSUED%'
);
IF @old_check IS NOT NULL
BEGIN
    DECLARE @drop_sql NVARCHAR(300) = N'ALTER TABLE dbo.staff_security_mail DROP CONSTRAINT ' + QUOTENAME(@old_check);
    EXEC sys.sp_executesql @drop_sql;
END;

ALTER TABLE dbo.staff_security_mail ADD CONSTRAINT CK_staff_mail_event CHECK (
    (order_id IS NULL AND order_number IS NULL AND reset_id IS NULL AND event_kind IN ('BACKUP_USED', 'TEST_ALERT')) OR
    (order_id IS NULL AND order_number IS NULL AND reset_id IS NOT NULL AND event_kind IN ('RESET_ISSUED', 'RESET_COMPLETED')) OR
    (order_id IS NOT NULL AND order_number IS NOT NULL AND reset_id IS NULL AND event_kind = 'ORDER_PLACED')
);

CREATE UNIQUE INDEX UX_staff_mail_order_recipient ON dbo.staff_security_mail(order_id, user_id) WHERE order_id IS NOT NULL;
CREATE INDEX IX_orders_web_pending_alerts ON dbo.orders(id DESC) INCLUDE (order_number, created_at)
    WHERE source = 'WEB' AND order_status = 'PENDING';
CREATE INDEX IX_article_views_rank_day ON dbo.article_views(viewed_on, article_id) INCLUDE (views);
