ALTER TABLE dbo.articles ADD is_hidden BIT NOT NULL CONSTRAINT DF_articles_is_hidden DEFAULT (0);

CREATE TABLE dbo.shop_policies (
    kind VARCHAR(8) NOT NULL PRIMARY KEY,
    draft_body NVARCHAR(MAX) NOT NULL DEFAULT N'',
    published_body NVARCHAR(MAX) NULL,
    CONSTRAINT CK_shop_policies_kind CHECK (kind IN ('SHIPPING', 'RETURNS'))
);

INSERT INTO dbo.shop_policies (kind) VALUES ('SHIPPING'), ('RETURNS');
