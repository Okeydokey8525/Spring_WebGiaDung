package vn.homestore.api.identity.api;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.identity.application.StaffService;
import vn.homestore.api.identity.security.SignedInUser;

import java.util.List;

/** Owners only, see SecurityConfig. */
@RestController
@RequestMapping("/api/v1/admin/staff")
public class AdminStaffController {

    private final StaffService staffService;

    public AdminStaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public List<StaffResponse> list() {
        return staffService.list();
    }

    @GetMapping("/{id}")
    public StaffResponse get(@PathVariable Long id) {
        return staffService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TemporaryPasswordResponse create(@Valid @RequestBody CreateStaffRequest request) {
        return staffService.create(request);
    }

    @PutMapping("/{id}")
    public StaffResponse update(
            @PathVariable Long id,
            @Valid @RequestBody SaveStaffRequest request,
            @AuthenticationPrincipal SignedInUser owner
    ) {
        return staffService.update(id, request, owner.accountId());
    }

    @PutMapping("/{id}/status")
    public StaffResponse setActive(
            @PathVariable Long id,
            @RequestBody UpdateCustomerStatusRequest request,
            @AuthenticationPrincipal SignedInUser owner
    ) {
        return staffService.setActive(id, request.active(), owner.accountId());
    }

    @PostMapping("/{id}/password")
    public TemporaryPasswordResponse resetPassword(
            @PathVariable Long id,
            @AuthenticationPrincipal SignedInUser owner
    ) {
        return staffService.resetPassword(id, owner.accountId());
    }
}
