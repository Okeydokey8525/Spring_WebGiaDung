package vn.homestore.api.catalog.goods.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.ConfirmCount;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.CountInput;
import vn.homestore.api.catalog.goods.api.PurchaseStockRequests.CountLine;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.CountHistory;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.CountPreviewRow;
import vn.homestore.api.catalog.goods.api.PurchaseStockResponse.CountResult;
import vn.homestore.api.catalog.goods.infrastructure.StockCountRepository;
import vn.homestore.api.catalog.variant.domain.ProductVariant;
import vn.homestore.api.common.error.InvalidRequestException;
import vn.homestore.api.common.error.ResourceConflictException;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.inventory.api.AdjustStockRequest;
import vn.homestore.api.inventory.application.InventoryService;
import vn.homestore.api.inventory.domain.InventoryItem;
import vn.homestore.api.inventory.infrastructure.InventoryRepository;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.function.Function;

@Service
@Transactional(readOnly = true)
public class StockCountService {
    private final StockReceiptService goods;
    private final InventoryRepository stock;
    private final InventoryService inventory;
    private final StockCountRepository counts;

    public StockCountService(StockReceiptService goods, InventoryRepository stock, InventoryService inventory,
                             StockCountRepository counts) {
        this.goods = goods;
        this.stock = stock;
        this.inventory = inventory;
        this.counts = counts;
    }

    public List<CountPreviewRow> preview(List<CountInput> inputs) {
        return resolve(inputs, CountInput::sku, false).stream()
                .map(row -> snapshot(row.variant(), row.input().counted(), false)).toList();
    }

    public List<CountHistory> history(String query, int page) {
        return counts.history(query, page);
    }

    @Transactional
    public CountResult confirm(ConfirmCount request) {
        String code = request.countCode().toString();
        String note = request.note() == null || request.note().isBlank() ? null : request.note().strip();
        Map<String, CountLine> inputs = distinct(request.rows(), CountLine::sku);
        var previous = counts.lock(code);
        if (previous.isPresent()) {
            List<CountPreviewRow> saved = counts.find(code);
            if (!Objects.equals(previous.get().note(), note) || saved.size() != inputs.size()
                    || !saved.stream().allMatch(row -> matches(row, inputs.get(key(row.sku()))))) {
                throw new ResourceConflictException("Phiếu kiểm này đã được ghi với nội dung khác.");
            }
            return new CountResult(code, saved, true);
        }

        var pending = new ArrayList<Resolved<CountPreviewRow>>();
        for (Resolved<CountLine> row : resolve(request.rows(), CountLine::sku, true)) {
            CountPreviewRow current = snapshot(row.variant(), row.input().counted(), true);
            if (!matches(current, row.input())) {
                throw new ResourceConflictException("Tồn hoặc lượng giữ của SKU " + current.sku()
                        + " đã đổi. Hãy kiểm lại và xem chênh lệch mới.");
            }
            if (!current.canConfirm()) {
                throw new ResourceConflictException("SKU " + current.sku() + " đang giữ " + current.reserved()
                        + " món, nhiều hơn số đếm. Xử lý lượng giữ trước khi điều chỉnh.");
            }
            pending.add(new Resolved<>(row.variant(), current));
        }
        counts.create(code, note, SignedInUser.current().map(SignedInUser::fullName).orElse(null));
        for (Resolved<CountPreviewRow> row : pending) {
            long variantId = row.variant().getId();
            CountPreviewRow confirmed = row.input();
            if (confirmed.difference() != 0) {
                inventory.adjustByHand(variantId, new AdjustStockRequest(confirmed.difference()));
            }
            counts.addLine(code, variantId, confirmed);
        }
        return new CountResult(code, pending.stream().map(Resolved::input).toList(), false);
    }

    private CountPreviewRow snapshot(ProductVariant variant, int counted, boolean lock) {
        var product = goods.productOf(variant);
        var found = stock.findByVariantId(variant.getId());
        if (lock && found.isPresent()) {
            inventory.lockStock(variant.getId());
        }
        InventoryItem item = found.orElse(null);
        int before = item == null ? 0 : item.getQuantityOnHand();
        int reserved = item == null ? 0 : item.getReservedQuantity();
        return new CountPreviewRow(variant.getSku(), product.getName(), variant.getTitle(), before, reserved,
                counted, counted - before, counted >= reserved || item.isAllowBackorder(),
                item == null ? null : item.getUpdatedAt());
    }

    private <T> List<Resolved<T>> resolve(List<T> rows, Function<T, String> sku, boolean lock) {
        Map<String, T> inputs = distinct(rows, sku);
        var found = new ArrayList<Resolved<T>>();
        var variantIds = new HashSet<Long>();
        for (var entry : inputs.entrySet()) {
            ProductVariant variant = goods.variant(entry.getKey(), lock);
            if (!variantIds.add(variant.getId())) throw duplicate(variant.getSku());
            found.add(new Resolved<>(variant, entry.getValue()));
        }
        if (lock) found.sort(Comparator.comparing(row -> row.variant().getId()));
        return found;
    }

    private static <T> Map<String, T> distinct(List<T> rows, Function<T, String> sku) {
        Map<String, T> map = new TreeMap<>();
        for (T row : rows) {
            String value = sku.apply(row);
            if (map.putIfAbsent(key(value), row) != null) throw duplicate(value);
        }
        return map;
    }

    private static boolean matches(CountPreviewRow saved, CountLine input) {
        return input != null && saved.counted() == input.counted() && saved.before() == input.before()
                && saved.reserved() == input.reserved() && Objects.equals(saved.inventoryUpdatedAt(), input.inventoryUpdatedAt());
    }

    private static InvalidRequestException duplicate(String sku) {
        return new InvalidRequestException("SKU trùng trong phiếu kiểm: " + sku);
    }

    private static String key(String sku) { return sku.strip().toUpperCase(Locale.ROOT); }

    private record Resolved<T>(ProductVariant variant, T input) {}
}
