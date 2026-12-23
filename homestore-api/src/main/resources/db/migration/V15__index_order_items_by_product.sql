-- Best sellers and "often bought together" look up order lines by product.
CREATE INDEX IX_order_items_product ON dbo.order_items(product_id) INCLUDE (order_id, quantity);
GO
