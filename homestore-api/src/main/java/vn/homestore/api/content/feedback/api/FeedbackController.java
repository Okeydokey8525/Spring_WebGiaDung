package vn.homestore.api.content.feedback.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import vn.homestore.api.content.feedback.application.FeedbackService;
import vn.homestore.api.content.feedback.application.FeedbackService.Entry;
import vn.homestore.api.content.feedback.application.FeedbackService.Kind;
import vn.homestore.api.content.feedback.application.FeedbackService.Work;
import vn.homestore.api.identity.security.SignedInUser;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class FeedbackController {
    private final FeedbackService service;

    public FeedbackController(FeedbackService service) {
        this.service = service;
    }

    @GetMapping("/products/{slug}/feedback")
    public List<Entry> published(@PathVariable String slug) {
        return service.published(slug);
    }

    @PostMapping("/products/{slug}/feedback")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void postProduct(@PathVariable String slug, @Valid @RequestBody ProductPost request,
                            @AuthenticationPrincipal SignedInUser user) {
        service.postProduct(user.accountId(), slug, request.kind(), request.rating(), request.body());
    }

    @GetMapping("/support")
    public List<Entry> support(@AuthenticationPrincipal SignedInUser user) {
        return service.support(user.accountId());
    }

    @PostMapping("/support")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void postSupport(@Valid @RequestBody SupportPost request, @AuthenticationPrincipal SignedInUser user) {
        service.postSupport(user.accountId(), request.body(), request.threadId());
    }

    @GetMapping("/admin/feedback")
    public List<Work> queue(@RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                            @RequestParam(required = false) Kind kind,
                            @RequestParam(required = false) Boolean handled,
                            @RequestParam(defaultValue = "") @Size(max = 100) String q) {
        return service.queue(page, kind, handled, q.strip());
    }

    @GetMapping("/admin/feedback/pending")
    public Pending pending() {
        return new Pending(service.pending());
    }

    @GetMapping("/admin/feedback/{id}/conversation")
    public List<Entry> conversation(@PathVariable long id) {
        return service.conversation(id);
    }

    public record Pending(long count) {}

    @PutMapping("/admin/feedback/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void handle(@PathVariable long id, @Valid @RequestBody Answer request) {
        service.handle(id, request.reply(), request.publish());
    }

    public record ProductPost(@NotNull Kind kind, @Min(1) @Max(5) Integer rating, @NotBlank @Size(max = 1000) String body) {}
    public record SupportPost(@NotBlank @Size(max = 1000) String body, @Min(1) Long threadId) {}
    public record Answer(@Size(max = 1000) String reply, boolean publish) {}
}
