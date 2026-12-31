CREATE TABLE dbo.order_failed_deliveries (
    order_id BIGINT NOT NULL PRIMARY KEY REFERENCES dbo.orders(id),
    reported_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
    reported_by NVARCHAR(120) NOT NULL,
    received_at DATETIME2(3) NULL,
    received_by NVARCHAR(120) NULL,
    inspected_at DATETIME2(3) NULL,
    inspected_by NVARCHAR(120) NULL,
    inspection_note NVARCHAR(400) NULL,
    CONSTRAINT CK_order_failed_deliveries_received CHECK (
        (received_at IS NULL AND received_by IS NULL)
        OR (received_at IS NOT NULL AND received_by IS NOT NULL)
    ),
    CONSTRAINT CK_order_failed_deliveries_inspected CHECK (
        (inspected_at IS NULL AND inspected_by IS NULL AND inspection_note IS NULL)
        OR (inspected_at IS NOT NULL AND inspected_by IS NOT NULL AND received_at IS NOT NULL)
    )
);

CREATE TABLE dbo.order_failed_delivery_items (
    order_id BIGINT NOT NULL REFERENCES dbo.order_failed_deliveries(order_id),
    order_item_id BIGINT NOT NULL UNIQUE REFERENCES dbo.order_items(id),
    sellable_quantity INT NOT NULL,
    damaged_quantity INT NOT NULL,
    CONSTRAINT PK_order_failed_delivery_items PRIMARY KEY (order_id, order_item_id),
    CONSTRAINT CK_order_failed_delivery_items_quantities CHECK (sellable_quantity >= 0 AND damaged_quantity >= 0)
);
