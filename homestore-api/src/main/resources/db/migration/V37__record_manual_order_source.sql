ALTER TABLE dbo.orders ADD source VARCHAR(10) NOT NULL
    CONSTRAINT DF_orders_source DEFAULT 'WEB' WITH VALUES;
GO
ALTER TABLE dbo.orders ADD CONSTRAINT CK_orders_source CHECK (source IN ('WEB', 'PHONE', 'ZALO'));

CREATE TABLE dbo.order_manual_requests (
    request_key CHAR(36) NOT NULL PRIMARY KEY,
    order_id BIGINT NOT NULL UNIQUE REFERENCES dbo.orders(id),
    entered_by BIGINT NULL REFERENCES dbo.user_accounts(id)
);
