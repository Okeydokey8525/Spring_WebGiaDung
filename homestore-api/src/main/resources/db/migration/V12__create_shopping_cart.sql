CREATE TABLE dbo.carts (
    id BIGINT IDENTITY(1,1) NOT NULL,
    user_id BIGINT NULL,
    session_token VARCHAR(100) NOT NULL,
    currency VARCHAR(3) NOT NULL CONSTRAINT DF_carts_currency DEFAULT 'VND',
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_carts_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_carts_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_carts PRIMARY KEY (id),
    CONSTRAINT FK_carts_user FOREIGN KEY (user_id) REFERENCES dbo.user_accounts(id) ON DELETE SET NULL,
    CONSTRAINT UX_carts_session_token UNIQUE (session_token)
);
GO

CREATE INDEX IX_carts_user_id ON dbo.carts(user_id);
GO

CREATE TABLE dbo.cart_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    cart_id BIGINT NOT NULL,
    variant_id BIGINT NOT NULL,
    quantity INT NOT NULL CONSTRAINT DF_cart_items_quantity DEFAULT 1,
    unit_price DECIMAL(19, 2) NOT NULL CONSTRAINT DF_cart_items_unit_price DEFAULT 0,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_cart_items_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_cart_items_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_cart_items PRIMARY KEY (id),
    CONSTRAINT FK_cart_items_cart FOREIGN KEY (cart_id) REFERENCES dbo.carts(id) ON DELETE CASCADE,
    CONSTRAINT FK_cart_items_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE NO ACTION,
    CONSTRAINT UX_cart_items_cart_variant UNIQUE (cart_id, variant_id),
    CONSTRAINT CK_cart_items_quantity_positive CHECK (quantity > 0),
    CONSTRAINT CK_cart_items_unit_price_nonnegative CHECK (unit_price >= 0)
);
GO

CREATE INDEX IX_cart_items_cart ON dbo.cart_items(cart_id);
GO
