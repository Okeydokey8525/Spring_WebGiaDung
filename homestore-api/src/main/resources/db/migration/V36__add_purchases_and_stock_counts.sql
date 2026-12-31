CREATE TABLE dbo.goods_suppliers (
    id BIGINT IDENTITY NOT NULL PRIMARY KEY,
    name NVARCHAR(160) NOT NULL,
    phone NVARCHAR(40) NULL,
    email NVARCHAR(180) NULL,
    address NVARCHAR(250) NULL,
    notes NVARCHAR(500) NULL,
    active BIT NOT NULL CONSTRAINT DF_goods_suppliers_active DEFAULT 1,
    CONSTRAINT UX_goods_suppliers_name UNIQUE (name)
);

CREATE TABLE dbo.goods_stock_receipt_batches (
    receipt_code NVARCHAR(80) NOT NULL PRIMARY KEY,
    supplier_id BIGINT NOT NULL REFERENCES dbo.goods_suppliers(id),
    supplier_name NVARCHAR(160) NOT NULL
);

ALTER TABLE dbo.goods_stock_receipts ADD unit_cost_vnd DECIMAL(19,2) NULL
    CONSTRAINT CK_goods_stock_receipts_unit_cost CHECK (unit_cost_vnd >= 0 AND unit_cost_vnd = FLOOR(unit_cost_vnd));

CREATE TABLE dbo.goods_stock_counts (
    count_code CHAR(36) NOT NULL PRIMARY KEY,
    note NVARCHAR(300) NULL,
    actor_name NVARCHAR(255) NULL,
    counted_at DATETIME2(3) NOT NULL CONSTRAINT DF_goods_stock_counts_counted_at DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.goods_stock_count_lines (
    count_code CHAR(36) NOT NULL REFERENCES dbo.goods_stock_counts(count_code),
    variant_id BIGINT NOT NULL REFERENCES dbo.product_variants(id),
    sku VARCHAR(80) NOT NULL,
    product_name NVARCHAR(255) NOT NULL,
    variant_title NVARCHAR(255) NOT NULL,
    quantity_before INT NOT NULL,
    reserved_quantity INT NOT NULL,
    quantity_counted INT NOT NULL,
    inventory_updated_at DATETIME2(3) NULL,
    CONSTRAINT PK_goods_stock_count_lines PRIMARY KEY (count_code, variant_id),
    CONSTRAINT CK_goods_stock_count_lines_quantities CHECK (
        quantity_before >= 0 AND reserved_quantity >= 0 AND quantity_counted >= 0
    )
);
CREATE INDEX IX_goods_stock_count_lines_sku ON dbo.goods_stock_count_lines(sku, count_code);
CREATE INDEX IX_goods_stock_counts_recent ON dbo.goods_stock_counts(counted_at DESC, count_code);
