CREATE TABLE dbo.order_payment_checks (
    id BIGINT IDENTITY NOT NULL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES dbo.orders(id),
    received_amount DECIMAL(19,2) NOT NULL,
    reference NVARCHAR(150) NULL,
    recorded_at DATETIME2(3) NOT NULL CONSTRAINT DF_order_payment_checks_recorded_at DEFAULT SYSUTCDATETIME(),
    recorded_by NVARCHAR(120) NOT NULL,
    CONSTRAINT CK_order_payment_checks_amount CHECK (received_amount >= 0 AND received_amount = FLOOR(received_amount))
);
CREATE INDEX IX_order_payment_checks_latest ON dbo.order_payment_checks(order_id, id DESC)
    INCLUDE (received_amount, reference, recorded_at, recorded_by);
