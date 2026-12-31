ALTER TABLE dbo.orders ADD
    delivery_latitude DECIMAL(9,6) NULL,
    delivery_longitude DECIMAL(9,6) NULL,
    CONSTRAINT CK_orders_delivery_point CHECK (
        (delivery_latitude IS NULL AND delivery_longitude IS NULL)
        OR (delivery_latitude IS NOT NULL AND delivery_longitude IS NOT NULL
            AND delivery_latitude BETWEEN -85 AND 85 AND delivery_longitude BETWEEN -180 AND 180)
    );
