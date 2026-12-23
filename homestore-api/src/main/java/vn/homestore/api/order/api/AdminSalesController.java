package vn.homestore.api.order.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.order.application.SalesPeriod;
import vn.homestore.api.order.application.SalesService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/sales")
public class AdminSalesController {

    private final SalesService salesService;

    public AdminSalesController(SalesService salesService) {
        this.salesService = salesService;
    }

    @GetMapping
    public SalesResponse summarize(@RequestParam(defaultValue = "month") String period) {
        return salesService.summarize(SalesPeriod.from(period), LocalDate.now());
    }
}
