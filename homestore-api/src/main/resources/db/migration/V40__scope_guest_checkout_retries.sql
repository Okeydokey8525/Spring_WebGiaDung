ALTER TABLE dbo.orders ADD checkout_session VARCHAR(36) NULL;

ALTER TABLE dbo.shop_changes DROP CONSTRAINT CK_shop_changes_kind;
ALTER TABLE dbo.shop_changes ADD CONSTRAINT CK_shop_changes_kind
    CHECK (kind IN ('PRICE', 'STOCK', 'ORDER_CANCELLED', 'PROMOTION', 'PAYMENT_SETTINGS'));
