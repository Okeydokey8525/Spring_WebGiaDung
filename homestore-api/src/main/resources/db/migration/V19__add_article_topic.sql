ALTER TABLE dbo.articles ADD
    topic VARCHAR(20) NOT NULL CONSTRAINT DF_articles_topic DEFAULT 'TIPS',
    CONSTRAINT CK_articles_topic CHECK (topic IN ('TIPS', 'NEW_GOODS', 'OFFERS', 'SHOP_NEWS'));
GO
