INSERT INTO dbo.attributes (name, slug, sort_order)
SELECT required.name, required.slug, required.position
FROM (VALUES (N'Chất liệu', 'chat-lieu', 0), (N'Đường kính', 'duong-kinh', 1), (N'Dùng bếp', 'dung-bep', 2))
    required(name, slug, position)
WHERE NOT EXISTS (SELECT 1 FROM dbo.attributes a WHERE a.slug = required.slug OR a.name = required.name);

INSERT INTO dbo.category_attributes (category_id, attribute_id, sort_order)
SELECT c.id, a.id, CASE a.slug WHEN 'chat-lieu' THEN 0 WHEN 'duong-kinh' THEN 1 ELSE 2 END
FROM dbo.categories c
JOIN dbo.attributes a ON a.slug IN ('chat-lieu', 'duong-kinh', 'dung-bep')
WHERE c.slug IN ('noi', 'chao')
AND NOT EXISTS (
    SELECT 1 FROM dbo.category_attributes saved WHERE saved.category_id = c.id AND saved.attribute_id = a.id
);

-- A kind titled exactly "24 cm" supplies a diameter. Product names or free-form descriptions may refer to other sizes.
DECLARE @diameter BIGINT = (SELECT id FROM dbo.attributes WHERE slug = 'duong-kinh');
DECLARE @sizes TABLE (variant_id BIGINT PRIMARY KEY, product_id BIGINT NOT NULL, cm INT NOT NULL);
INSERT INTO @sizes
SELECT v.id, p.id, inches.cm
FROM dbo.products p JOIN dbo.categories c ON c.id = p.category_id
JOIN dbo.product_variants v ON v.product_id = p.id
CROSS APPLY (SELECT TRY_CONVERT(int, NULLIF(REPLACE(REPLACE(LOWER(TRIM(v.title)), N' ', N''), N'cm', N''), N'')) AS cm) inches
WHERE c.slug IN ('noi', 'chao') AND p.status <> 'ARCHIVED' AND v.status <> 'ARCHIVED'
AND LOWER(REPLACE(TRIM(v.title), N' ', N'')) = CONCAT(inches.cm, 'cm')
AND inches.cm BETWEEN 1 AND 1000;

INSERT INTO dbo.attribute_values (attribute_id, value, slug, sort_order)
SELECT DISTINCT @diameter, CONCAT(s.cm, N' cm'), CONCAT(s.cm, '-cm'), s.cm
FROM @sizes s
WHERE @diameter IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM dbo.attribute_values av
    WHERE av.attribute_id = @diameter AND (av.value = CONCAT(s.cm, N' cm') OR av.slug = CONCAT(s.cm, '-cm'))
);

INSERT INTO dbo.product_attributes (product_id, attribute_id, sort_order)
SELECT DISTINCT s.product_id, @diameter, 1 FROM @sizes s
WHERE @diameter IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM dbo.product_attributes pa WHERE pa.product_id = s.product_id AND pa.attribute_id = @diameter
);

DECLARE @diameters TABLE (variant_id BIGINT, product_attribute_id BIGINT, value_id BIGINT);
INSERT INTO @diameters
SELECT s.variant_id, pa.id, av.id FROM @sizes s
JOIN dbo.product_attributes pa ON pa.product_id = s.product_id AND pa.attribute_id = @diameter
JOIN dbo.attribute_values av ON av.attribute_id = @diameter AND av.value = CONCAT(s.cm, N' cm')
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.variant_attribute_values vav WHERE vav.variant_id = s.variant_id AND vav.product_attribute_id = pa.id
);

INSERT INTO dbo.product_attribute_values (product_attribute_id, attribute_value_id, sort_order)
SELECT DISTINCT d.product_attribute_id, d.value_id, 0 FROM @diameters d
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.product_attribute_values old WHERE old.product_attribute_id = d.product_attribute_id
    AND old.attribute_value_id = d.value_id
);
INSERT INTO dbo.variant_attribute_values (variant_id, product_attribute_id, attribute_value_id)
SELECT variant_id, product_attribute_id, value_id FROM @diameters;

-- Convert the documented stove combinations into single choices, retaining the original dictionary values.
DECLARE @stove BIGINT = (SELECT id FROM dbo.attributes WHERE slug = 'dung-bep');
DECLARE @stoves TABLE (label NVARCHAR(120), slug VARCHAR(160));
INSERT INTO @stoves VALUES (N'Bếp ga', 'bep-ga'), (N'Bếp than', 'bep-than'), (N'Bếp từ', 'bep-tu');
DECLARE @combined TABLE (assignment_id BIGINT, old_id BIGINT, value_text NVARCHAR(120));
INSERT INTO @combined
SELECT pa.id, av.id, av.value
FROM dbo.product_attributes pa JOIN dbo.products p ON p.id = pa.product_id
JOIN dbo.categories c ON c.id = p.category_id
JOIN dbo.product_attribute_values pav ON pav.product_attribute_id = pa.id
JOIN dbo.attribute_values av ON av.id = pav.attribute_value_id
WHERE pa.attribute_id = @stove AND c.slug IN ('noi', 'chao') AND p.status <> 'ARCHIVED'
AND av.value IN (N'Bếp ga, bếp từ', N'Bếp ga, bếp than')
AND NOT EXISTS (SELECT 1 FROM dbo.variant_attribute_values own WHERE own.product_attribute_id = pa.id);

INSERT INTO dbo.attribute_values (attribute_id, value, slug)
SELECT @stove, s.label, s.slug FROM @stoves s
WHERE EXISTS (SELECT 1 FROM @combined)
AND NOT EXISTS (
    SELECT 1 FROM dbo.attribute_values av WHERE av.attribute_id = @stove AND (av.value = s.label OR av.slug = s.slug)
);

INSERT INTO dbo.product_attribute_values (product_attribute_id, attribute_value_id)
SELECT DISTINCT parts.assignment_id, av.id FROM @combined parts
CROSS APPLY STRING_SPLIT(parts.value_text, N',') part
JOIN @stoves s ON LOWER(TRIM(part.value)) = LOWER(s.label)
JOIN dbo.attribute_values av ON av.attribute_id = @stove AND av.value = s.label
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.product_attribute_values old WHERE old.product_attribute_id = parts.assignment_id
    AND old.attribute_value_id = av.id
);
DELETE pav FROM dbo.product_attribute_values pav
JOIN @combined parts ON parts.assignment_id = pav.product_attribute_id AND parts.old_id = pav.attribute_value_id
WHERE 2 = (
    SELECT COUNT(*) FROM dbo.product_attribute_values replaced
    JOIN dbo.attribute_values av ON av.id = replaced.attribute_value_id
    WHERE replaced.product_attribute_id = parts.assignment_id
    AND EXISTS (SELECT 1 FROM STRING_SPLIT(parts.value_text, N',') part WHERE LOWER(TRIM(part.value)) = LOWER(av.value))
);
