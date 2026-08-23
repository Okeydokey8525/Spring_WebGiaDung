package vn.homestore.api.identity.api;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import vn.homestore.api.identity.application.AdminCustomerService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/customers")
public class AdminCustomerController {

    private final AdminCustomerService adminCustomerService;

    public AdminCustomerController(AdminCustomerService adminCustomerService) {
        this.adminCustomerService = adminCustomerService;
    }

    @GetMapping
    public List<AdminCustomerResponse> getAllCustomers() {
        return adminCustomerService.getAllCustomers();
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateCustomerStatus(@PathVariable Long id, @RequestBody UpdateCustomerStatusRequest request) {
        adminCustomerService.updateCustomerStatus(id, request.active());
    }
}
