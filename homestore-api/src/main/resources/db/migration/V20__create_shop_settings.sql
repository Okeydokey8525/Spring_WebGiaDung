-- One shop, so exactly one row. Everything the owner has not agreed to publish stays NULL.
CREATE TABLE dbo.shop_settings (
    id INT NOT NULL,
    phone VARCHAR(15) NULL,
    zalo VARCHAR(15) NULL,
    address NVARCHAR(200) NULL,
    opening_hours NVARCHAR(100) NULL,
    owner_name NVARCHAR(100) NULL,
    tax_code VARCHAR(20) NULL,
    bank_name NVARCHAR(60) NULL,
    bank_account_number VARCHAR(30) NULL,
    bank_account_name NVARCHAR(100) NULL,
    transfer_qr_url NVARCHAR(500) NULL,
    is_ordering_open BIT NOT NULL,
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_shop_settings_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_shop_settings PRIMARY KEY (id),
    CONSTRAINT CK_shop_settings_one_row CHECK (id = 1)
);
GO

-- A new web starts closed, because taking orders needs a notice to the authorities first (docs/PHAP_LY_VAN_HANH.md).
-- A web that already has orders keeps taking them.
INSERT INTO dbo.shop_settings (id, is_ordering_open)
SELECT 1, CASE WHEN EXISTS (SELECT 1 FROM dbo.orders) THEN 1 ELSE 0 END;
GO
