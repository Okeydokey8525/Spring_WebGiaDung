ALTER TABLE dbo.product_views ADD search_opens INT NOT NULL
    CONSTRAINT DF_product_views_search_opens DEFAULT 0;
GO

ALTER TABLE dbo.product_views ADD CONSTRAINT CK_product_views_search_opens
    CHECK (search_opens BETWEEN 0 AND views);
GO
