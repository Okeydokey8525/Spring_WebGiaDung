CREATE TABLE dbo.promotions (
    id BIGINT IDENTITY(1,1) NOT NULL,
    name NVARCHAR(80) NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_promotions_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_promotions_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_promotions PRIMARY KEY (id),
    CONSTRAINT CK_promotions_dates CHECK (ends_on >= starts_on)
);
GO

CREATE INDEX IX_promotions_dates ON dbo.promotions(ends_on, starts_on);
GO

-- The price of a variant while the promotion runs. product_variants.price is never touched, so it comes back by itself.
CREATE TABLE dbo.promotion_prices (
    promotion_id BIGINT NOT NULL,
    variant_id BIGINT NOT NULL,
    price DECIMAL(19, 2) NOT NULL,

    CONSTRAINT PK_promotion_prices PRIMARY KEY (promotion_id, variant_id),
    CONSTRAINT FK_promotion_prices_promotion FOREIGN KEY (promotion_id) REFERENCES dbo.promotions(id) ON DELETE CASCADE,
    CONSTRAINT FK_promotion_prices_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE CASCADE,
    CONSTRAINT CK_promotion_prices_price CHECK (price > 0)
);
GO

CREATE INDEX IX_promotion_prices_variant ON dbo.promotion_prices(variant_id) INCLUDE (price);
GO

ALTER TABLE dbo.banners
ADD opens_discounts BIT NOT NULL CONSTRAINT DF_banners_opens_discounts DEFAULT 0;
GO

ALTER TABLE dbo.banners
ADD CONSTRAINT CK_banners_discounts_link CHECK (opens_discounts = 0 OR (category_id IS NULL AND product_id IS NULL));
GO
