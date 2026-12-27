-- Specs worth asking for when goods of this category are posted. A child category without its own rows uses its parent's.
CREATE TABLE dbo.category_attributes (
    category_id BIGINT NOT NULL,
    attribute_id BIGINT NOT NULL,
    sort_order INT NOT NULL,

    CONSTRAINT PK_category_attributes PRIMARY KEY (category_id, attribute_id),
    CONSTRAINT FK_category_attributes_category FOREIGN KEY (category_id) REFERENCES dbo.categories(id) ON DELETE CASCADE,
    CONSTRAINT FK_category_attributes_attribute FOREIGN KEY (attribute_id) REFERENCES dbo.attributes(id) ON DELETE CASCADE,
    CONSTRAINT CK_category_attributes_sort_order CHECK (sort_order >= 0)
);
GO

CREATE INDEX IX_category_attributes_attribute ON dbo.category_attributes(attribute_id);
GO

-- One promise per line, shown on every goods page. NULL until the owner writes one.
ALTER TABLE dbo.shop_settings
ADD promises NVARCHAR(1000) NULL;
GO
