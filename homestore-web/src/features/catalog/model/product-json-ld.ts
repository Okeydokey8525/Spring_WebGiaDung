import { pictureToShare } from '@/lib/picture-size';
import type { PublicProductDetail } from './public-product';

/** Chỉ ghi điều shop đã nhập; không có đánh giá, chính sách đổi trả thì không ghi. */
export function productJsonLd(
  product: PublicProductDetail,
  absoluteUrl: (path: string) => string
): Record<string, unknown> {
  const url = absoluteUrl(`/products/${product.slug}`);
  const pictures = (product.media ?? []).map(({ url: picture }) =>
    absoluteUrl(pictureToShare(picture))
  );
  const offers = (product.variants ?? [])
    .filter(({ price }) => price > 0)
    .map((variant) => ({
      '@type': 'Offer',
      url: absoluteUrl(`/products/${product.slug}?loai=${variant.id}`),
      sku: variant.sku,
      price: variant.price,
      priceCurrency: variant.currency,
      availability: `https://schema.org/${variant.inStock ? 'InStock' : 'OutOfStock'}`,
      ...(variant.discountEndsOn && {
        priceValidUntil: variant.discountEndsOn,
      }),
    }));

  return {
    '@type': 'Product',
    name: product.name,
    url,
    ...(product.shortDescription && { description: product.shortDescription }),
    ...(pictures.length > 0 && { image: pictures }),
    ...(product.brand && {
      brand: { '@type': 'Brand', name: product.brand.name },
    }),
    ...(offers.length > 0 && { offers }),
  };
}
