CREATE TABLE dbo.goods_stock_receipts (
    receipt_code NVARCHAR(80) NOT NULL,
    sku VARCHAR(80) NOT NULL,
    variant_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    quantity_after INT NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_goods_stock_receipts_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_goods_stock_receipts PRIMARY KEY (receipt_code, sku),
    CONSTRAINT FK_goods_stock_receipts_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id),
    CONSTRAINT CK_goods_stock_receipts_quantities CHECK (quantity > 0 AND quantity_after >= quantity)
);
