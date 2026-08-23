CREATE TABLE dbo.orders (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_number VARCHAR(32) NOT NULL,
    user_id BIGINT NULL,
    customer_name NVARCHAR(120) NOT NULL,
    customer_email NVARCHAR(320) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    shipping_address_line1 NVARCHAR(255) NOT NULL,
    shipping_ward NVARCHAR(100) NULL,
    shipping_district NVARCHAR(100) NOT NULL,
    shipping_province NVARCHAR(100) NOT NULL,
    shipping_country VARCHAR(2) NOT NULL CONSTRAINT DF_orders_shipping_country DEFAULT 'VN',
    order_notes NVARCHAR(500) NULL,
    payment_method VARCHAR(30) NOT NULL CONSTRAINT DF_orders_payment_method DEFAULT 'COD',
    payment_status VARCHAR(30) NOT NULL CONSTRAINT DF_orders_payment_status DEFAULT 'PENDING',
    order_status VARCHAR(30) NOT NULL CONSTRAINT DF_orders_order_status DEFAULT 'PENDING',
    currency VARCHAR(3) NOT NULL CONSTRAINT DF_orders_currency DEFAULT 'VND',
    subtotal DECIMAL(19, 2) NOT NULL,
    shipping_fee DECIMAL(19, 2) NOT NULL CONSTRAINT DF_orders_shipping_fee DEFAULT 0,
    discount_amount DECIMAL(19, 2) NOT NULL CONSTRAINT DF_orders_discount_amount DEFAULT 0,
    total_amount DECIMAL(19, 2) NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_orders_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_orders_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_orders PRIMARY KEY (id),
    CONSTRAINT FK_orders_user FOREIGN KEY (user_id) REFERENCES dbo.user_accounts(id) ON DELETE SET NULL,
    CONSTRAINT UX_orders_order_number UNIQUE (order_number),
    CONSTRAINT CK_orders_subtotal CHECK (subtotal >= 0),
    CONSTRAINT CK_orders_total_amount CHECK (total_amount >= 0)
);
GO

CREATE INDEX IX_orders_user_id ON dbo.orders(user_id);
CREATE INDEX IX_orders_status ON dbo.orders(order_status, payment_status, created_at);
GO

CREATE TABLE dbo.order_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_id BIGINT NOT NULL,
    variant_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    product_name NVARCHAR(255) NOT NULL,
    product_slug VARCHAR(255) NOT NULL,
    variant_title NVARCHAR(255) NOT NULL,
    sku VARCHAR(100) NOT NULL,
    thumbnail_url VARCHAR(2048) NULL,
    unit_price DECIMAL(19, 2) NOT NULL,
    quantity INT NOT NULL,
    line_total DECIMAL(19, 2) NOT NULL,
    attributes_json NVARCHAR(MAX) NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_order_items_created_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_order_items PRIMARY KEY (id),
    CONSTRAINT FK_order_items_order FOREIGN KEY (order_id) REFERENCES dbo.orders(id) ON DELETE CASCADE,
    CONSTRAINT FK_order_items_variant FOREIGN KEY (variant_id) REFERENCES dbo.product_variants(id) ON DELETE NO ACTION,
    CONSTRAINT FK_order_items_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE NO ACTION,
    CONSTRAINT CK_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT CK_order_items_unit_price CHECK (unit_price >= 0)
);
GO

CREATE INDEX IX_order_items_order ON dbo.order_items(order_id);
GO
