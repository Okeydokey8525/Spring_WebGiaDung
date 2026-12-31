package vn.homestore.api.content.home.api;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PathVariable;
import vn.homestore.api.identity.security.SignedInUser;
import vn.homestore.api.content.home.infrastructure.HomeVersions;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.content.home.application.HomeService;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/home")
public class AdminHomeController {

    private final HomeService homeService;

    private final HomeVersions versions;

    public AdminHomeController(HomeService homeService, HomeVersions versions) {
        this.homeService = homeService;
        this.versions = versions;
    }

    @GetMapping
    public AdminHomeResponse get() {
        return homeService.edit(LocalDate.now());
    }

    @GetMapping("/draft")
    public Draft draft(@AuthenticationPrincipal SignedInUser user) {
        return new Draft(versions.draft(user.accountId()));
    }

    @PutMapping("/draft")
    public Draft saveDraft(@AuthenticationPrincipal SignedInUser user, @Valid @RequestBody SaveHomeRequest request) {
        homeService.validate(request);
        versions.saveDraft(user.accountId(), request);
        return new Draft(request);
    }

    @GetMapping("/versions")
    public List<HomeVersions.Summary> versions() {
        return versions.list();
    }

    @GetMapping("/versions/{id}")
    public Draft version(@PathVariable long id) {
        return new Draft(versions.version(id));
    }

    public record Draft(SaveHomeRequest layout) {}

    @PutMapping
    public AdminHomeResponse save(@Valid @RequestBody SaveHomeRequest request) {
        return homeService.save(request, LocalDate.now());
    }
}
