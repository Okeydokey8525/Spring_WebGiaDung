CREATE TABLE dbo.product_variants (
    id BIGINT IDENTITY(1,1) NOT NULL,
    product_id BIGINT NOT NULL,
    sku VARCHAR(80) NOT NULL,
    barcode VARCHAR(100) NULL,
    title NVARCHAR(200) NOT NULL,
    status VARCHAR(20) NOT NULL CONSTRAINT DF_product_variants_status DEFAULT 'ACTIVE',
    sort_order INT NOT NULL CONSTRAINT DF_product_variants_sort_order DEFAULT 0,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_product_variants_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_product_variants_updated_at DEFAULT SYSUTCDATETIME(),
    archived_at DATETIME2(3) NULL,

    CONSTRAINT PK_product_variants PRIMARY KEY (id),
    CONSTRAINT FK_product_variants_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE NO ACTION,
    CONSTRAINT UX_product_variants_sku UNIQUE (sku),
    CONSTRAINT CK_product_variants_status CHECK (status IN ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED')),
    CONSTRAINT CK_product_variants_archive_consistency CHECK (
        (status = 'ARCHIVED' AND archived_at IS NOT NULL) OR
        (status <> 'ARCHIVED' AND archived_at IS NULL)
    ),
    CONSTRAINT CK_product_variants_sort_order_nonnegative CHECK (sort_order >= 0)
);
GO

CREATE INDEX IX_product_variants_product_status_sort ON dbo.product_variants(product_id, status, sort_order);
GO

CREATE TABLE dbo.variant_attribute_values (
    id BIGINT IDENTITY(1,1) NOT NULL,
    variant_id BIGINT NOT NULL,
    product_attribute_id BIGINT NOT NULL,
    attribute_value_id BIGINT NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_variant_attribute_values_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_variant_attribute_values_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_variant_attribute_values PRIMARY KEY (id),
    CONSTRAINT FK_variant_attribute_values_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE NO ACTION,
    CONSTRAINT FK_variant_attribute_values_product_attribute FOREIGN KEY (product_attribute_id) REFERENCES dbo.product_attributes(id) ON DELETE NO ACTION,
    CONSTRAINT FK_variant_attribute_values_attribute_value FOREIGN KEY (attribute_value_id) REFERENCES dbo.attribute_values(id) ON DELETE NO ACTION,
    CONSTRAINT UX_variant_attribute_values_variant_attribute UNIQUE (variant_id, product_attribute_id)
);
GO

CREATE INDEX IX_variant_attribute_values_variant ON dbo.variant_attribute_values(variant_id);
GO
