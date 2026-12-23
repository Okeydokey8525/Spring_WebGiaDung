ALTER TABLE dbo.products ADD
    weight_grams INT NULL,
    length_cm INT NULL,
    width_cm INT NULL,
    height_cm INT NULL;
GO

ALTER TABLE dbo.products ADD
    CONSTRAINT CK_products_weight_positive CHECK (weight_grams > 0),
    CONSTRAINT CK_products_length_positive CHECK (length_cm > 0),
    CONSTRAINT CK_products_width_positive CHECK (width_cm > 0),
    CONSTRAINT CK_products_height_positive CHECK (height_cm > 0);
GO
