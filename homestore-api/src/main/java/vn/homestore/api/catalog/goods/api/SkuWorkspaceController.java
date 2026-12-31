package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.goods.application.SkuWorkspace;
import vn.homestore.api.catalog.goods.application.StockReceiptService;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/goods/warehouse")
public class SkuWorkspaceController {
    private final SkuWorkspace warehouse;
    private final StockReceiptService receipts;

    public SkuWorkspaceController(SkuWorkspace warehouse, StockReceiptService receipts) {
        this.warehouse = warehouse;
        this.receipts = receipts;
    }

    @GetMapping
    public List<Stock> stock(@RequestParam(defaultValue = "") @Size(max = 150) String q,
                             @RequestParam(defaultValue = "false") boolean low,
                             @RequestParam(defaultValue = "7") @Min(1) @Max(90) int leadDays,
                             @RequestParam(defaultValue = "0") @Min(0) int page) {
        return warehouse.stock(q, low, leadDays, page);
    }

    @GetMapping("/receipts")
    public List<Receipt> history(@RequestParam(defaultValue = "") @Size(max = 80) String q,
                                 @RequestParam(defaultValue = "0") @Min(0) int page) {
        return receipts.history(q, page);
    }

    @PutMapping("/prices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void prices(@Valid @RequestBody PriceBatch batch) {
        warehouse.changePrices(batch.rows());
    }

    public record Stock(long productId, String sku, String product, String kind, BigDecimal price,
                        boolean onSale, int onHand, int available, int threshold, long sold, long suggested) {}
    public record Receipt(String code, String sku, long productId, String product, int before, int added,
                          int after, String actor, Instant receivedAt, String supplierName,
                          BigDecimal unitCost, BigDecimal lineCost) {}
    public record PriceBatch(@NotEmpty @Size(max = 50) List<@NotNull @Valid Price> rows) {}
    public record Price(@NotBlank @Size(max = 80) String sku,
                        @NotNull @Min(0) @Max(1_000_000_000) BigDecimal expected,
                        @NotNull @Positive @Max(1_000_000_000) BigDecimal price) {}
}
