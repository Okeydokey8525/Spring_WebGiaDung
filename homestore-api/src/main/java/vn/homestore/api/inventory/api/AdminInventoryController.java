package vn.homestore.api.inventory.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.inventory.application.InventoryService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/inventory")
public class AdminInventoryController {

    private final InventoryService inventoryService;

    public AdminInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/variants/{variantId}")
    public InventoryResponse getInventoryByVariantId(@PathVariable Long variantId) {
        return inventoryService.getInventoryByVariantId(variantId);
    }

    @PutMapping("/variants/{variantId}")
    public InventoryResponse updateInventory(
            @PathVariable Long variantId,
            @Valid @RequestBody UpdateInventoryRequest request
    ) {
        return inventoryService.updateInventory(variantId, request);
    }

    @PostMapping("/variants/{variantId}/adjust")
    public InventoryResponse adjustStock(
            @PathVariable Long variantId,
            @Valid @RequestBody AdjustStockRequest request
    ) {
        return inventoryService.adjustStock(variantId, request);
    }

    @GetMapping("/low-stock")
    public List<InventoryResponse> listLowStockItems() {
        return inventoryService.listLowStockItems();
    }

    @GetMapping
    public List<InventoryResponse> listAll() {
        return inventoryService.listAll();
    }
}
