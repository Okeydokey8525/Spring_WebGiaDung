CREATE TABLE dbo.inventory_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    variant_id BIGINT NOT NULL,
    sku VARCHAR(80) NOT NULL,
    quantity_on_hand INT NOT NULL CONSTRAINT DF_inventory_items_quantity_on_hand DEFAULT 0,
    reserved_quantity INT NOT NULL CONSTRAINT DF_inventory_items_reserved_quantity DEFAULT 0,
    low_stock_threshold INT NOT NULL CONSTRAINT DF_inventory_items_low_stock_threshold DEFAULT 5,
    allow_backorder BIT NOT NULL CONSTRAINT DF_inventory_items_allow_backorder DEFAULT 0,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_inventory_items_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_inventory_items_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_inventory_items PRIMARY KEY (id),
    CONSTRAINT FK_inventory_items_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE NO ACTION,
    CONSTRAINT UX_inventory_items_variant UNIQUE (variant_id),
    CONSTRAINT UX_inventory_items_sku UNIQUE (sku),
    CONSTRAINT CK_inventory_items_quantity_on_hand_nonnegative CHECK (quantity_on_hand >= 0),
    CONSTRAINT CK_inventory_items_reserved_quantity_nonnegative CHECK (reserved_quantity >= 0),
    CONSTRAINT CK_inventory_items_reserved_not_exceed_on_hand CHECK (reserved_quantity <= quantity_on_hand OR allow_backorder = 1),
    CONSTRAINT CK_inventory_items_low_stock_threshold_nonnegative CHECK (low_stock_threshold >= 0)
);
GO

CREATE INDEX IX_inventory_items_variant_sku ON dbo.inventory_items(variant_id, sku);
GO

CREATE INDEX IX_inventory_items_stock_levels ON dbo.inventory_items(quantity_on_hand, reserved_quantity, low_stock_threshold);
GO
