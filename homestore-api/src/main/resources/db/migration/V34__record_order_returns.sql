CREATE TABLE dbo.order_returns (
    id BIGINT IDENTITY NOT NULL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES dbo.orders(id),
    request_key VARCHAR(36) NOT NULL,
    mode VARCHAR(10) NOT NULL,
    status VARCHAR(12) NOT NULL,
    reason NVARCHAR(400) NULL,
    refund_amount DECIMAL(19,2) NULL,
    opened_at DATETIME2(3) NOT NULL CONSTRAINT DF_order_returns_opened_at DEFAULT SYSUTCDATETIME(),
    inspected_at DATETIME2(3) NULL,
    completed_at DATETIME2(3) NULL,
    opened_by NVARCHAR(120) NOT NULL,
    inspected_by NVARCHAR(120) NULL,
    completed_by NVARCHAR(120) NULL,
    CONSTRAINT UX_order_returns_request UNIQUE (order_id, request_key),
    CONSTRAINT CK_order_returns_mode CHECK (mode IN ('REFUND', 'EXCHANGE')),
    CONSTRAINT CK_order_returns_stage CHECK (
        (status IN ('OPEN', 'CANCELLED') AND inspected_at IS NULL AND completed_at IS NULL)
        OR (status = 'INSPECTED' AND inspected_at IS NOT NULL AND completed_at IS NULL)
        OR (status = 'COMPLETED' AND inspected_at IS NOT NULL AND completed_at IS NOT NULL)
    ),
    CONSTRAINT CK_order_returns_amount CHECK (
        (refund_amount IS NULL AND (status <> 'COMPLETED' OR mode = 'EXCHANGE'))
        OR (refund_amount IS NOT NULL AND refund_amount >= 0 AND status = 'COMPLETED' AND mode = 'REFUND')
    )
);

CREATE TABLE dbo.order_return_items (
    return_id BIGINT NOT NULL REFERENCES dbo.order_returns(id),
    order_item_id BIGINT NOT NULL REFERENCES dbo.order_items(id),
    quantity INT NOT NULL,
    restock_quantity INT NULL,
    replacement_variant_id BIGINT NULL REFERENCES dbo.product_variants(id),
    replacement_sku VARCHAR(100) NULL,
    CONSTRAINT PK_order_return_items PRIMARY KEY (return_id, order_item_id),
    CONSTRAINT CK_order_return_items_quantity CHECK (
        quantity > 0 AND (restock_quantity IS NULL OR restock_quantity BETWEEN 0 AND quantity)
    ),
    CONSTRAINT CK_order_return_items_replacement CHECK (
        (replacement_variant_id IS NULL AND replacement_sku IS NULL)
        OR (replacement_variant_id IS NOT NULL AND replacement_sku IS NOT NULL AND restock_quantity IS NOT NULL)
    )
);
