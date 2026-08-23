ALTER TABLE dbo.product_variants
ADD price DECIMAL(19, 2) NOT NULL CONSTRAINT DF_product_variants_price DEFAULT 0,
    compare_at_price DECIMAL(19, 2) NULL,
    cost_price DECIMAL(19, 2) NULL,
    currency VARCHAR(3) NOT NULL CONSTRAINT DF_product_variants_currency DEFAULT 'VND';
GO

ALTER TABLE dbo.product_variants
ADD CONSTRAINT CK_product_variants_price_nonnegative CHECK (price >= 0),
    CONSTRAINT CK_product_variants_compare_at_price_check CHECK (compare_at_price IS NULL OR compare_at_price >= price),
    CONSTRAINT CK_product_variants_cost_price_nonnegative CHECK (cost_price IS NULL OR cost_price >= 0);
GO

CREATE INDEX IX_product_variants_pricing ON dbo.product_variants(product_id, price, status);
GO
