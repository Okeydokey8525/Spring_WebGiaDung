package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
import vn.homestore.api.catalog.goods.application.GoodsService;
import vn.homestore.api.catalog.goods.application.GoodsTab;
import vn.homestore.api.catalog.goods.application.StockReceiptService;

/** One call per screen: product, kinds, stock and pictures are saved together or not at all. */
@RestController
@RequestMapping("/api/v1/admin/goods")
public class AdminGoodsController {

    private static final int MAX_PAGE_SIZE = 100;

    private final GoodsService goodsService;
    private final StockReceiptService stockReceipts;

    public AdminGoodsController(GoodsService goodsService, StockReceiptService stockReceipts) {
        this.goodsService = goodsService;
        this.stockReceipts = stockReceipts;
    }

    @GetMapping
    public GoodsPageResponse list(
            @RequestParam(name = "q", required = false) String query,
            @RequestParam(defaultValue = "all") String tab,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return goodsService.list(
                query, GoodsTab.from(tab), Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE));
    }

    /** Filled in for the owner while the name is typed; empty when nothing in the shop looks alike. */
    @GetMapping("/category-suggestion")
    public CategorySuggestionResponse suggestCategory(@RequestParam String name) {
        return new CategorySuggestionResponse(goodsService.suggestCategory(name));
    }

    @GetMapping("/{id}")
    public GoodsResponse get(@PathVariable Long id) {
        return goodsService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoodsResponse create(@Valid @RequestBody SaveGoodsRequest request) {
        return goodsService.create(request);
    }

    @GetMapping("/receipts/sku")
    public StockReceiptResult.Item sku(@RequestParam @NotBlank @Size(max = 80) String sku) {
        return stockReceipts.find(sku);
    }

    @PostMapping("/receipts")
    public StockReceiptResult receive(@Valid @RequestBody StockReceiptRequest request) {
        return stockReceipts.receive(request);
    }

    @PutMapping("/{id}")
    public GoodsResponse update(@PathVariable Long id, @Valid @RequestBody SaveGoodsRequest request) {
        return goodsService.update(id, request);
    }

    @PutMapping("/{id}/on-sale")
    public GoodsResponse setOnSale(@PathVariable Long id, @Valid @RequestBody OnSaleRequest request) {
        return goodsService.setOnSale(id, request.onSale());
    }
}
