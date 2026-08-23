CREATE TABLE dbo.product_media (
    id BIGINT IDENTITY(1,1) NOT NULL,
    product_id BIGINT NOT NULL,
    variant_id BIGINT NULL,
    url NVARCHAR(1000) NOT NULL,
    alt_text NVARCHAR(255) NULL,
    media_type VARCHAR(20) NOT NULL CONSTRAINT DF_product_media_media_type DEFAULT 'IMAGE',
    is_primary BIT NOT NULL CONSTRAINT DF_product_media_is_primary DEFAULT 0,
    sort_order INT NOT NULL CONSTRAINT DF_product_media_sort_order DEFAULT 0,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_product_media_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_product_media_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_product_media PRIMARY KEY (id),
    CONSTRAINT FK_product_media_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE NO ACTION,
    CONSTRAINT FK_product_media_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE NO ACTION,
    CONSTRAINT CK_product_media_media_type CHECK (media_type IN ('IMAGE', 'VIDEO')),
    CONSTRAINT CK_product_media_sort_order_nonnegative CHECK (sort_order >= 0)
);
GO

CREATE INDEX IX_product_media_product_sort ON dbo.product_media(product_id, is_primary, sort_order);
GO

CREATE INDEX IX_product_media_variant ON dbo.product_media(variant_id);
GO
