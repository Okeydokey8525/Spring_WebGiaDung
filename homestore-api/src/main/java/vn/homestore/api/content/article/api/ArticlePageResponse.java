package vn.homestore.api.content.article.api;

import org.springframework.data.domain.Page;

import java.util.List;

public record ArticlePageResponse<T>(List<T> items, int page, long totalElements, int totalPages) {

    public static <T> ArticlePageResponse<T> from(Page<T> page) {
        return new ArticlePageResponse<>(
                page.getContent(), page.getNumber(), page.getTotalElements(), page.getTotalPages());
    }
}
