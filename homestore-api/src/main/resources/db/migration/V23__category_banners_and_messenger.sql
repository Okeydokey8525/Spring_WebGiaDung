-- The wide picture at the top of a goods block on the home page, in one size for computers and one for phones.
ALTER TABLE dbo.categories
ADD banner_url NVARCHAR(500) NULL,
    banner_phone_url NVARCHAR(500) NULL;
GO

ALTER TABLE dbo.shop_settings
ADD messenger_url NVARCHAR(200) NULL;
GO
