package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.goods.application.StockCountService;
import vn.homestore.api.catalog.goods.application.StockReceiptService;
import vn.homestore.api.catalog.goods.infrastructure.SupplierRepository;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/goods/warehouse")
public class PurchaseStockController {
    private final SupplierRepository suppliers;
    private final StockReceiptService receipts;
    private final StockCountService counts;

    public PurchaseStockController(SupplierRepository suppliers, StockReceiptService receipts, StockCountService counts) {
        this.suppliers = suppliers;
        this.receipts = receipts;
        this.counts = counts;
    }

    @GetMapping("/suppliers")
    public List<PurchaseStockResponse.Supplier> suppliers(@RequestParam(defaultValue = "") @Size(max = 160) String q,
                                                           @RequestParam(defaultValue = "false") boolean activeOnly,
                                                           @RequestParam(defaultValue = "0") @Min(0) int page) {
        return suppliers.search(q.strip(), activeOnly, page);
    }

    @PostMapping("/suppliers")
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseStockResponse.Supplier addSupplier(@Valid @RequestBody PurchaseStockRequests.SaveSupplier request) {
        return suppliers.save(null, request);
    }

    @PutMapping("/suppliers/{id}")
    public PurchaseStockResponse.Supplier editSupplier(@PathVariable long id,
                                                       @Valid @RequestBody PurchaseStockRequests.SaveSupplier request) {
        return suppliers.save(id, request);
    }

    @PostMapping("/receipt-batches")
    public PurchaseStockResponse.Batch receive(@Valid @RequestBody PurchaseStockRequests.ReceiptBatch request) {
        return receipts.receiveBatch(request);
    }

    @PostMapping("/stock-counts/preview")
    public List<PurchaseStockResponse.CountPreviewRow> preview(@Valid @RequestBody PurchaseStockRequests.CountPreview request) {
        return counts.preview(request.rows());
    }

    @PostMapping("/stock-counts")
    public PurchaseStockResponse.CountResult confirm(@Valid @RequestBody PurchaseStockRequests.ConfirmCount request) {
        return counts.confirm(request);
    }

    @GetMapping("/stock-counts")
    public List<PurchaseStockResponse.CountHistory> history(@RequestParam(defaultValue = "") @Size(max = 80) String q,
                                                            @RequestParam(defaultValue = "0") @Min(0) int page) {
        return counts.history(q.strip(), page);
    }
}
