-- MAIN banners slide in the middle of the home page, SIDE banners stand on both sides of them.
ALTER TABLE dbo.banners
ADD place VARCHAR(10) NOT NULL CONSTRAINT DF_banners_place DEFAULT 'MAIN';
GO

ALTER TABLE dbo.banners
ADD CONSTRAINT CK_banners_place CHECK (place IN ('MAIN', 'SIDE'));
GO

-- One row per product per day, so counting stays small however many customers look.
CREATE TABLE dbo.product_views (
    product_id BIGINT NOT NULL,
    viewed_on DATE NOT NULL,
    views INT NOT NULL,

    CONSTRAINT PK_product_views PRIMARY KEY (product_id, viewed_on),
    CONSTRAINT FK_product_views_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE CASCADE,
    CONSTRAINT CK_product_views_views CHECK (views > 0)
);
GO

CREATE INDEX IX_product_views_day ON dbo.product_views(viewed_on) INCLUDE (views);
GO

CREATE TABLE dbo.home_sections (
    section_key VARCHAR(30) NOT NULL,
    position INT NOT NULL,
    is_shown BIT NOT NULL,

    CONSTRAINT PK_home_sections PRIMARY KEY (section_key)
);
GO

INSERT INTO dbo.home_sections (section_key, position, is_shown)
VALUES ('QUICK_CATEGORIES', 1, 1), ('DISCOUNTS', 2, 1), ('BEST_SELLERS', 3, 1), ('NEEDS', 4, 1),
       ('GROUPS', 5, 1), ('VIEWED', 6, 1), ('NEWS', 7, 1);
GO

-- Only the category groups the owner decided about; every other group is ordered by what customers buy and view.
-- pinned_position is NULL for a group that has no block of its own.
CREATE TABLE dbo.home_groups (
    category_id BIGINT NOT NULL,
    pinned_position INT NULL,

    CONSTRAINT PK_home_groups PRIMARY KEY (category_id),
    CONSTRAINT FK_home_groups_category FOREIGN KEY (category_id) REFERENCES dbo.categories(id) ON DELETE CASCADE
);
GO

-- The best seller row appears once this many different goods were really ordered in the period.
ALTER TABLE dbo.shop_settings
ADD best_seller_minimum INT NOT NULL CONSTRAINT DF_shop_settings_best_seller_minimum DEFAULT 5,
    CONSTRAINT CK_shop_settings_best_seller_minimum CHECK (best_seller_minimum BETWEEN 3 AND 10);
GO
