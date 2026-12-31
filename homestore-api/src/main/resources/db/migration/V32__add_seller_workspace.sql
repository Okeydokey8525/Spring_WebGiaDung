ALTER TABLE dbo.goods_stock_receipts ADD actor_name NVARCHAR(255) NULL;
CREATE INDEX IX_goods_stock_receipts_sku ON dbo.goods_stock_receipts (sku, created_at DESC);

CREATE TABLE dbo.home_layout_versions (
    id BIGINT IDENTITY PRIMARY KEY,
    draft_owner BIGINT NULL REFERENCES dbo.user_accounts(id) ON DELETE CASCADE,
    layout_json NVARCHAR(MAX) NOT NULL,
    saved_at DATETIME2(3) NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE UNIQUE INDEX UX_home_layout_draft ON dbo.home_layout_versions(draft_owner) WHERE draft_owner IS NOT NULL;

ALTER TABLE dbo.articles ADD selected_product_ids VARCHAR(240) NULL;
ALTER TABLE dbo.customer_feedback ADD thread_id BIGINT NULL REFERENCES dbo.customer_feedback(id);
CREATE INDEX IX_customer_feedback_thread ON dbo.customer_feedback(thread_id, id);

CREATE TABLE dbo.catalog_search_daily (
    event_day DATE NOT NULL,
    term NVARCHAR(64) NOT NULL,
    searches BIGINT NOT NULL,
    misses BIGINT NOT NULL,
    opens BIGINT NOT NULL,
    adds BIGINT NOT NULL,
    CONSTRAINT PK_catalog_search_daily PRIMARY KEY (event_day, term)
);
