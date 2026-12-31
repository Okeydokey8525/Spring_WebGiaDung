CREATE TABLE dbo.customer_feedback (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES dbo.user_accounts(id),
    product_id BIGINT NULL REFERENCES dbo.products(id),
    kind VARCHAR(12) NOT NULL,
    rating INT NULL,
    body NVARCHAR(1000) NOT NULL,
    reply NVARCHAR(1000) NULL,
    visible BIT NOT NULL CONSTRAINT DF_customer_feedback_visible DEFAULT 0,
    handled BIT NOT NULL CONSTRAINT DF_customer_feedback_handled DEFAULT 0,
    created_at DATETIME2 NOT NULL CONSTRAINT DF_customer_feedback_created DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_customer_feedback_kind CHECK (
        (kind = 'REVIEW' AND product_id IS NOT NULL AND rating IS NOT NULL AND rating BETWEEN 1 AND 5)
        OR (kind = 'QUESTION' AND product_id IS NOT NULL AND rating IS NULL)
        OR (kind = 'SUPPORT' AND product_id IS NULL AND rating IS NULL AND visible = 0)
    )
);

CREATE UNIQUE INDEX UX_customer_feedback_review ON dbo.customer_feedback(user_id, product_id)
    WHERE kind = 'REVIEW';
CREATE INDEX IX_customer_feedback_product ON dbo.customer_feedback(product_id, visible, id DESC);
CREATE INDEX IX_customer_feedback_user ON dbo.customer_feedback(user_id, kind, id DESC);
CREATE INDEX IX_customer_feedback_queue ON dbo.customer_feedback(handled, id DESC);
