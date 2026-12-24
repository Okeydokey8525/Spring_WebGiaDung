CREATE TABLE dbo.articles (
    id BIGINT IDENTITY(1,1) NOT NULL,
    title NVARCHAR(150) NOT NULL,
    slug VARCHAR(180) NOT NULL,
    body NVARCHAR(MAX) NOT NULL,
    cover_image_url NVARCHAR(500) NULL,
    published_on DATE NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_articles_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_articles_updated_at DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_articles PRIMARY KEY (id),
    CONSTRAINT UQ_articles_slug UNIQUE (slug)
);
GO

CREATE INDEX IX_articles_published_on ON dbo.articles(published_on DESC, id DESC);
GO

CREATE TABLE dbo.article_tags (
    article_id BIGINT NOT NULL,
    position INT NOT NULL,
    name NVARCHAR(50) NOT NULL,

    CONSTRAINT PK_article_tags PRIMARY KEY (article_id, position),
    CONSTRAINT FK_article_tags_article FOREIGN KEY (article_id) REFERENCES dbo.articles(id) ON DELETE CASCADE
);
GO

CREATE INDEX IX_article_tags_name ON dbo.article_tags(name, article_id);
GO
