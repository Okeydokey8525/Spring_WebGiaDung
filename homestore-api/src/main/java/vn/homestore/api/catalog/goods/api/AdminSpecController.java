package vn.homestore.api.catalog.goods.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.homestore.api.catalog.goods.application.SpecService;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/categories/{categoryId}")
public class AdminSpecController {

    private final SpecService specService;

    public AdminSpecController(SpecService specService) {
        this.specService = specService;
    }

    @GetMapping("/specs")
    public CategorySpecs get(@PathVariable Long categoryId) {
        return specService.ofCategory(categoryId);
    }

    @PutMapping("/specs")
    public CategorySpecs save(@PathVariable Long categoryId, @Valid @RequestBody CategorySpecs specs) {
        return specService.saveForCategory(categoryId, specs.names());
    }

    /** What the goods form asks for: the list above, then what similar goods already have. */
    @GetMapping("/spec-suggestions")
    public List<SpecSuggestion> suggest(@PathVariable Long categoryId) {
        return specService.suggest(categoryId);
    }
}
