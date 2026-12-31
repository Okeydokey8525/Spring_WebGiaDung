package vn.homestore.api.shop.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.shop.application.ShopPolicyService;

import java.util.List;

@RestController
public class ShopPolicyController {
    public enum Kind { SHIPPING, RETURNS }
    public enum Action { SAVE_DRAFT, PUBLISH, HIDE }
    public record Edit(@NotNull Action action, @Size(max = 20_000) String body) {}
    public record Draft(Kind kind, String draftBody, String publishedBody) {}
    public record Published(Kind kind, String body) {}

    private final ShopPolicyService policies;

    public ShopPolicyController(ShopPolicyService policies) {
        this.policies = policies;
    }

    @GetMapping("/api/v1/shop/policies")
    public List<Published> published() {
        return policies.published();
    }

    @GetMapping("/api/v1/admin/shop/policies")
    public List<Draft> drafts() {
        return policies.drafts();
    }

    @PutMapping("/api/v1/admin/shop/policies/{kind}")
    public Draft edit(@PathVariable Kind kind, @Valid @RequestBody Edit request) {
        return policies.edit(kind, request);
    }
}
