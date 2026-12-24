import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { JsonLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui';
import {
  fetchPublicCategories,
  fetchPublicProductBySlug,
  fetchRelatedProducts,
} from '@/features/catalog/data/catalog-api';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import {
  categoryHref,
  findCategoryPath,
} from '@/features/catalog/model/product-filter';
import { productJsonLd } from '@/features/catalog/model/product-json-ld';
import { ProductDetailClient } from '@/features/product-detail/components/product-detail-client';
import { ProductDetailInfo } from '@/features/product-detail/components/product-detail-info';
import { ProductRow } from '@/features/product-detail/components/product-row';
import { RecentlyViewed } from '@/features/product-detail/components/recently-viewed';
import { fetchShop } from '@/features/shop/data/public-shop';
import { contactOf, hasContact } from '@/lib/config/shop';
import { pictureAt } from '@/lib/picture-size';
import { absoluteUrl, pageInfo } from '@/lib/seo';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

/** Mỗi hàng 4 món: một hàng cùng loại, một hàng dùng kèm. */
const ROW = 4;

const getProduct = cache(fetchPublicProductBySlug);

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: 'Không tìm thấy sản phẩm' };

  const media = product.media ?? [];
  const picture = (media.find(({ isPrimary }) => isPrimary) ?? media[0])?.url;
  return pageInfo({
    title: product.seoTitle ?? product.name,
    description:
      product.seoDescription ?? product.shortDescription ?? undefined,
    path: `/products/${product.slug}`,
    picture: picture && pictureAt(picture, 1200),
  });
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, categories, related, shop] = await Promise.all([
    getProduct(slug),
    fetchPublicCategories(),
    fetchRelatedProducts(slug, ROW * 3),
    fetchShop(),
  ]);
  if (!product) notFound();

  const isSameKind = (item: PublicProductSummary) =>
    item.category?.slug === product.category?.slug;
  const similar = related.filter(isSameKind).slice(0, ROW);
  const others = related.filter((item) => !isSameKind(item)).slice(0, ROW);

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <JsonLd data={productJsonLd(product, absoluteUrl)} />
      <Breadcrumb
        links={[
          { href: '/', label: 'Trang chủ' },
          ...findCategoryPath(categories, product.category?.slug).map(
            (category) => ({
              href: categoryHref(category.slug),
              label: category.name,
            })
          ),
        ]}
      />
      <ProductDetailClient
        key={product.id}
        product={product}
        contact={contactOf(shop)}
      />
      <ProductDetailInfo
        product={product}
        isOrderingOpen={shop.isOrderingOpen}
        hasContact={hasContact(contactOf(shop))}
      />
      <ProductRow title="Món tương tự" products={similar} />
      <ProductRow title="Nhà mình có cần thêm?" products={others} />
      <RecentlyViewed currentSlug={product.slug} />
    </Container>
  );
}
