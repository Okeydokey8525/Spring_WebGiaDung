package vn.homestore.api.content.article.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.time.LocalDate;
import java.util.List;

/**
 * @param topic       null to take the one found in the text
 * @param tags        hashtags without the #, null to take the ones found in the text
 * @param publishedOn first day customers can read it
 */
public record SaveArticleRequest(
        @NotBlank(message = "Nhập tên bài.")
        @Size(max = 150, message = "Tên bài dài quá 150 chữ cái.")
        String title,

        @NotBlank(message = "Viết nội dung bài.")
        @Size(max = 20_000, message = "Bài dài quá 20.000 chữ cái.")
        String body,

        ArticleTopic topic,

        String coverImageUrl,

        @Size(max = 10, message = "Chọn nhiều nhất 10 hashtag.")
        List<@NotBlank(message = "Có hashtag đang trống.")
             @Size(max = 50, message = "Hashtag dài quá 50 chữ cái.") String> tags,

        @NotNull(message = "Chọn ngày đăng.")
        LocalDate publishedOn,

        @Size(max = 8)
        List<@NotNull @jakarta.validation.constraints.Positive Long> productIds,

        Boolean hidden
) {
}
