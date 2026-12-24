CREATE TABLE dbo.banners (
    id BIGINT IDENTITY(1,1) NOT NULL,
    title NVARCHAR(80) NOT NULL,
    wide_image_url NVARCHAR(500) NOT NULL,
    phone_image_url NVARCHAR(500) NOT NULL,
    category_id BIGINT NULL,
    product_id BIGINT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_banners_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_banners_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_banners PRIMARY KEY (id),
    CONSTRAINT FK_banners_category FOREIGN KEY (category_id) REFERENCES dbo.categories(id) ON DELETE SET NULL,
    CONSTRAINT FK_banners_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE NO ACTION,
    CONSTRAINT CK_banners_one_link CHECK (category_id IS NULL OR product_id IS NULL),
    CONSTRAINT CK_banners_dates CHECK (ends_on >= starts_on)
);
GO

CREATE INDEX IX_banners_starts_on ON dbo.banners(starts_on DESC, id DESC);
GO
