CREATE TABLE dbo.order_shipment_batches (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_order_shipment_batches_created_at DEFAULT SYSUTCDATETIME()
);

ALTER TABLE dbo.orders ADD
    shipping_carrier VARCHAR(24) NULL,
    shipping_carrier_name NVARCHAR(80) NULL,
    tracking_code VARCHAR(64) NULL,
    shipment_revision INT NOT NULL CONSTRAINT DF_orders_shipment_revision DEFAULT 0,
    shipment_batch VARCHAR(36) NULL REFERENCES dbo.order_shipment_batches(id);
GO

ALTER TABLE dbo.orders ADD CONSTRAINT CK_orders_shipment_details CHECK (
    (shipping_carrier IS NULL AND shipping_carrier_name IS NULL AND tracking_code IS NULL AND shipment_batch IS NULL)
    OR (shipping_carrier IS NOT NULL AND shipping_carrier IN ('GHN', 'GHTK', 'VIETTEL_POST', 'VNPOST', 'JT', 'SPX', 'SELF', 'OTHER')
        AND ((shipping_carrier = 'OTHER' AND shipping_carrier_name IS NOT NULL)
             OR (shipping_carrier <> 'OTHER' AND shipping_carrier_name IS NULL)))
);

CREATE INDEX IX_orders_shipment_batch ON dbo.orders(shipment_batch, id) WHERE shipment_batch IS NOT NULL;
