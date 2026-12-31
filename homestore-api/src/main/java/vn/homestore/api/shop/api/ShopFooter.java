package vn.homestore.api.shop.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ShopFooter(
        @Size(max = 180) String tagline,
        @Email @Size(max = 180) String supportEmail,
        @Size(max = 300) String facebookUrl,
        @Size(max = 40) String exploreTitle,
        @Size(max = 40) String helpTitle,
        @Size(max = 40) String contactTitle,
        @Size(max = 6) List<@NotNull @Valid Link> links
) {
    public record Link(@NotBlank @Size(max = 60) String label, @NotBlank @Size(max = 300) String url) {}
}
