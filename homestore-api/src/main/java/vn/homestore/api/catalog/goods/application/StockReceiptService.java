package vn.homestore.api.catalog.goods.application;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.ReceiptBatch;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.ReceiptLine;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.Batch;
import vn.homestore.api.catalog.goods.api.StockReceiptRequest;
import vn.homestore.api.catalog.goods.api.StockReceiptResult;
import vn.homestore.api.catalog.goods.infrastructure.SupplierRepository;
import vn.homestore.api.catalog.product.domain.Product;
import vn.homestore.api.catalog.product.domain.ProductStatus;
import vn.homestore.api.catalog.product.infrastructure.ProductRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.catalog.variant.domain.VariantStatus;
import vn.homestore.api.catalog.variant.infrastructure.ProductVariantRepository;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceNotFoundException;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.catalog.goods.api.SkuWorkspaceController;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

@Service
public class StockReceiptService {
    private final JdbcTemplate jdbc;
    private final ProductVariantRepository variants;
    private final ProductRepository products;
    private final InventoryRepository stock;
    private final InventoryService inventory;
    private final SupplierRepository suppliers;

    public StockReceiptService(JdbcTemplate jdbc, ProductVariantRepository variants, ProductRepository products,
                               InventoryRepository stock, InventoryService inventory, SupplierRepository suppliers) {
        this.jdbc = jdbc;
        this.variants = variants;
        this.products = products;
        this.stock = stock;
        this.inventory = inventory;
        this.suppliers = suppliers;
    }

    @Transactional(readOnly = true)
    public StockReceiptResult.Item find(String sku) {
        ProductVariant variant = variant(sku.strip(), false);
        Product product = productOf(variant);
        int quantity = stock.findByVariantId(variant.getId()).map(InventoryItem::getQuantityOnHand).orElse(0);
        return new StockReceiptResult.Item(product.getId(), variant.getSku(), product.getName(), variant.getTitle(), quantity);
    }

    @Transactional(readOnly = true)
    public List<SkuWorkspaceController.Receipt> history(String query, int page) {
        return jdbc.query("""
                SELECT r.receipt_code, r.sku, p.id, p.name, r.quantity, r.quantity_after, r.actor_name, r.created_at,
                       b.supplier_name, r.unit_cost_vnd, r.unit_cost_vnd * r.quantity AS line_cost
                FROM dbo.goods_stock_receipts r
                JOIN dbo.product_variants v ON v.id = r.variant_id JOIN dbo.products p ON p.id = v.product_id
                LEFT JOIN dbo.goods_stock_receipt_batches b ON b.receipt_code = r.receipt_code
                WHERE ? = '' OR r.receipt_code = ? OR r.sku = ?
                ORDER BY r.created_at DESC, r.receipt_code, r.sku
                OFFSET ? ROWS FETCH NEXT 51 ROWS ONLY
                """, (row, index) -> new SkuWorkspaceController.Receipt(
                row.getString("receipt_code"), row.getString("sku"), row.getLong("id"), row.getString("name"),
                row.getInt("quantity_after") - row.getInt("quantity"), row.getInt("quantity"),
                row.getInt("quantity_after"), row.getString("actor_name"),
                row.getObject("created_at", java.time.LocalDateTime.class).toInstant(java.time.ZoneOffset.UTC),
                row.getString("supplier_name"), row.getBigDecimal("unit_cost_vnd"), row.getBigDecimal("line_cost")),
                query, query, query, (long) page * 50);
    }

    @Transactional
    public StockReceiptResult receive(StockReceiptRequest request) {
        String code = request.receiptCode().toUpperCase(Locale.ROOT);
        String sku = request.sku().strip();
        if (lockBatch(code).isPresent()) {
            throw new ResourceConflictException("Mã này thuộc phiếu nhập theo lô đã ghi nhận.");
        }
        // The range lock also protects a receipt/SKU that has not been inserted yet.
        List<Receipt> prior = jdbc.query("""
                SELECT v.product_id, r.sku, r.quantity, r.quantity_after
                FROM dbo.goods_stock_receipts r WITH (UPDLOCK, HOLDLOCK)
                JOIN dbo.product_variants v ON v.id = r.variant_id
                WHERE r.receipt_code = ? AND r.sku = ?
                """, (row, index) -> new Receipt(row.getLong("product_id"), row.getString("sku"),
                row.getInt("quantity"), row.getInt("quantity_after"), null), code, sku);
        if (!prior.isEmpty()) {
            Receipt saved = prior.get(0);
            if (saved.quantity() != request.quantity()) {
                throw new ResourceConflictException("Phiếu này đã nhập SKU " + saved.sku() + " với số lượng khác.");
            }
            return new StockReceiptResult(saved.productId(), saved.sku(), saved.quantityAfter(), true);
        }

        ProductVariant variant = variant(sku, true);
        productOf(variant);
        return add(code, variant, request.quantity(), null);
    }

    @Transactional
    public Batch receiveBatch(ReceiptBatch request) {
        String code = request.receiptCode().toUpperCase(Locale.ROOT);
        Map<String, ReceiptLine> inputs = new TreeMap<>();
        for (ReceiptLine line : request.rows()) {
            if (inputs.putIfAbsent(key(line.sku()), line) != null) {
                throw new InvalidRequestException("SKU trùng trong phiếu: " + line.sku());
            }
        }
        var prior = lockBatch(code);
        List<Receipt> saved = jdbc.query("""
                SELECT v.product_id, r.sku, r.quantity, r.quantity_after, r.unit_cost_vnd
                FROM dbo.goods_stock_receipts r JOIN dbo.product_variants v ON v.id = r.variant_id
                WHERE r.receipt_code = ? ORDER BY r.sku
                """, (row, index) -> new Receipt(row.getLong("product_id"), row.getString("sku"),
                row.getInt("quantity"), row.getInt("quantity_after"), row.getBigDecimal("unit_cost_vnd")), code);
        BigDecimal total = inputs.values().stream()
                .map(line -> line.unitCost().multiply(BigDecimal.valueOf(line.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (prior.isPresent()) {
            BatchHeader batch = prior.get();
            if (batch.supplierId() != request.supplierId() || saved.size() != inputs.size()
                    || !saved.stream().allMatch(row -> row.matches(inputs.get(key(row.sku()))))) {
                throw new ResourceConflictException("Mã phiếu đã dùng cho lô hàng có nội dung khác.");
            }
            return new Batch(code, batch.supplierName(), total, saved.stream().map(row ->
                    new StockReceiptResult(row.productId(), row.sku(), row.quantityAfter(), true)).toList(), true);
        }
        if (!saved.isEmpty()) {
            throw new ResourceConflictException("Mã phiếu đã dùng trước đây. Nhập mã mới cho lô hàng này.");
        }

        var supplier = suppliers.lockActive(request.supplierId());
        var pending = new ArrayList<Incoming>();
        var variantIds = new java.util.HashSet<Long>();
        for (var entry : inputs.entrySet()) {
            ProductVariant variant = variant(entry.getKey(), true);
            if (!variantIds.add(variant.getId())) throw new InvalidRequestException("SKU trùng: " + variant.getSku());
            productOf(variant);
            pending.add(new Incoming(variant, entry.getValue()));
        }
        jdbc.update("""
                INSERT INTO dbo.goods_stock_receipt_batches(receipt_code, supplier_id, supplier_name) VALUES (?, ?, ?)
                """, code, supplier.id(), supplier.name());
        pending.sort(Comparator.comparing(incoming -> incoming.variant().getId()));
        List<StockReceiptResult> items = new ArrayList<>();
        for (Incoming incoming : pending) {
            ReceiptLine line = incoming.line();
            items.add(add(code, incoming.variant(), line.quantity(), line.unitCost()));
        }
        return new Batch(code, supplier.name(), total, items, false);
    }

    private Optional<BatchHeader> lockBatch(String code) {
        return jdbc.query("""
                SELECT supplier_id, supplier_name FROM dbo.goods_stock_receipt_batches WITH (UPDLOCK, HOLDLOCK)
                WHERE receipt_code = ?
                """, (row, index) -> new BatchHeader(row.getLong("supplier_id"), row.getString("supplier_name")), code)
                .stream().findFirst();
    }

    private StockReceiptResult add(String code, ProductVariant variant, int quantity, BigDecimal unitCost) {
        int quantityAfter = inventory.adjustByHand(variant.getId(), new AdjustStockRequest(quantity)).quantityOnHand();
        jdbc.update("""
                INSERT INTO dbo.goods_stock_receipts(receipt_code, sku, variant_id, quantity, quantity_after, actor_name, unit_cost_vnd)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, code, variant.getSku(), variant.getId(), quantity, quantityAfter,
                SignedInUser.current().map(SignedInUser::fullName).orElse(null), unitCost);
        return new StockReceiptResult(variant.getProductId(), variant.getSku(), quantityAfter, false);
    }

    ProductVariant variant(String sku, boolean lock) {
        return (lock ? variants.lockBySku(sku) : variants.findBySku(sku))
                .filter(variant -> variant.getStatus() != VariantStatus.ARCHIVED)
                .orElseThrow(() -> missing(sku));
    }

    Product productOf(ProductVariant variant) {
        return products.findById(variant.getProductId()).filter(product -> product.getStatus() != ProductStatus.ARCHIVED)
                .orElseThrow(() -> missing(variant.getSku()));
    }

    private static ResourceNotFoundException missing(String sku) {
        return new ResourceNotFoundException("Không tìm thấy SKU đang dùng: " + sku);
    }

    private static String key(String sku) { return sku.strip().toUpperCase(Locale.ROOT); }

    private record Receipt(long productId, String sku, int quantity, int quantityAfter, BigDecimal unitCost) {
        boolean matches(ReceiptLine input) {
            return input != null && quantity == input.quantity() && unitCost.compareTo(input.unitCost()) == 0;
        }
    }

    private record BatchHeader(long supplierId, String supplierName) {}
    private record Incoming(ProductVariant variant, ReceiptLine line) {}
}
