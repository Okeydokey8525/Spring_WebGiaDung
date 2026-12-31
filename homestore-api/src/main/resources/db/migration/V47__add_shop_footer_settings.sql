ALTER TABLE dbo.shop_settings ADD footer_settings NVARCHAR(MAX) NULL
    CONSTRAINT CK_shop_footer_settings_json CHECK (footer_settings IS NULL OR ISJSON(footer_settings) = 1);
