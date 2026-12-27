-- One row per article per day, like product_views.
CREATE TABLE dbo.article_views (
    article_id BIGINT NOT NULL,
    viewed_on DATE NOT NULL,
    views INT NOT NULL,

    CONSTRAINT PK_article_views PRIMARY KEY (article_id, viewed_on),
    CONSTRAINT FK_article_views_article FOREIGN KEY (article_id) REFERENCES dbo.articles(id) ON DELETE CASCADE,
    CONSTRAINT CK_article_views_views CHECK (views > 0)
);
GO
