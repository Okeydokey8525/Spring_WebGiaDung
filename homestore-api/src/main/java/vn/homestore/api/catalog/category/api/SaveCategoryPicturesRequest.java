package vn.homestore.api.catalog.category.api;

/** Addresses returned by the picture upload; a missing one takes that picture off the web. */
public record SaveCategoryPicturesRequest(
    String imageUrl,
    String bannerUrl,
    String bannerPhoneUrl
) {}
