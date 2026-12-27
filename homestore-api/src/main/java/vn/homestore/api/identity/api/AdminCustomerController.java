package vn.homestore.api.identity.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.identity.application.AdminCustomerService;

@RestController
@RequestMapping("/api/v1/admin/customers")
public class AdminCustomerController {

    private static final int MAX_SIZE = 100;

    private final AdminCustomerService adminCustomerService;

    public AdminCustomerController(AdminCustomerService adminCustomerService) {
        this.adminCustomerService = adminCustomerService;
    }

    @GetMapping
    public AdminCustomerResponse find(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return adminCustomerService.find(q, Math.max(page, 0), Math.min(Math.max(size, 1), MAX_SIZE));
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateCustomerStatus(@PathVariable Long id, @RequestBody UpdateCustomerStatusRequest request) {
        adminCustomerService.updateCustomerStatus(id, request.active());
    }
}
