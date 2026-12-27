-- ADMIN is the shop owner and may do everything. STAFF may open only the parts listed in staff_parts.
ALTER TABLE dbo.user_accounts DROP CONSTRAINT CK_user_accounts_role;
GO

ALTER TABLE dbo.user_accounts
ADD CONSTRAINT CK_user_accounts_role CHECK (role IN ('CUSTOMER', 'STAFF', 'ADMIN'));
GO

-- A signed-in session remembers credentials_version; a new password raises it, which ends every older session.
ALTER TABLE dbo.user_accounts
ADD must_change_password BIT NOT NULL CONSTRAINT DF_user_accounts_must_change_password DEFAULT 0,
    credentials_version INT NOT NULL CONSTRAINT DF_user_accounts_credentials_version DEFAULT 0;
GO

CREATE TABLE dbo.staff_parts (
    user_id BIGINT NOT NULL,
    part VARCHAR(20) NOT NULL,

    CONSTRAINT PK_staff_parts PRIMARY KEY (user_id, part),
    CONSTRAINT FK_staff_parts_user FOREIGN KEY (user_id) REFERENCES dbo.user_accounts(id) ON DELETE CASCADE,
    CONSTRAINT CK_staff_parts_part CHECK (part IN
        ('ORDERS', 'CUSTOMERS', 'GOODS', 'CATEGORIES', 'NEWS', 'BANNERS', 'PROMOTIONS', 'SALES'))
);
GO

-- Who changed a price or a stock number by hand, cancelled an order or touched a promotion. Rows are only added.
-- subject and actor_name are copies, so an entry still reads right after a rename. target_id is the product, order
-- or promotion, without a foreign key because a promotion can be deleted.
CREATE TABLE dbo.shop_changes (
    id BIGINT IDENTITY(1,1) NOT NULL,
    kind VARCHAR(20) NOT NULL,
    actor_id BIGINT NULL,
    actor_name NVARCHAR(320) NOT NULL,
    subject NVARCHAR(500) NOT NULL,
    target_id BIGINT NULL,
    old_value DECIMAL(19, 2) NULL,
    new_value DECIMAL(19, 2) NULL,
    changed_at DATETIME2(3) NOT NULL,

    CONSTRAINT PK_shop_changes PRIMARY KEY (id),
    CONSTRAINT FK_shop_changes_actor FOREIGN KEY (actor_id) REFERENCES dbo.user_accounts(id),
    CONSTRAINT CK_shop_changes_kind CHECK (kind IN ('PRICE', 'STOCK', 'ORDER_CANCELLED', 'PROMOTION'))
);
GO

CREATE INDEX IX_shop_changes_kind ON dbo.shop_changes(kind, id);
GO

-- The customers page groups orders by phone number.
CREATE INDEX IX_orders_customer_phone ON dbo.orders(customer_phone, created_at);
GO
