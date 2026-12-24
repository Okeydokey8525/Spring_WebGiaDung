package vn.homestore.api.content.article.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** A text still being written, so it may be empty. */
public record PreviewArticleRequest(
        @NotNull @Size(max = 150) String title,
        @NotNull @Size(max = 20_000) String body,
        @Size(max = 10) List<@NotNull @Size(max = 50) String> tags
) {
}
