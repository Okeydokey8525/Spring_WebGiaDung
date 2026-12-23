import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { Container } from '@/components/ui';
import {
  fetchPublicCategories,
  fetchPublicProductBySlug,
  fetchRelatedProducts,
} from '@/features/catalog/data/catalog-api';
import {
  categoryHref,
  findCategoryPath,
} from '@/features/catalog/model/product-filter';
import { ProductDetailClient } from '@/features/product-detail/components/product-detail-client';
import { ProductDetailInfo } from '@/features/product-detail/components/product-detail-info';
import { ProductRow } from '@/features/product-detail/components/product-row';
import { RecentlyViewed } from '@/features/product-detail/components/recently-viewed';
import { getShopContact } from '@/lib/config/shop';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

const getProduct = cache(fetchPublicProductBySlug);

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: 'Không tìm thấy sản phẩm' };

  return {
    title: product.seoTitle ?? product.name,
    description:
      product.seoDescription ?? product.shortDescription ?? undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [product, categories, related] = await Promise.all([
    getProduct(slug),
    fetchPublicCategories(),
    fetchRelatedProducts(slug),
  ]);
  if (!product) notFound();

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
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
        contact={getShopContact()}
      />
      <ProductDetailInfo product={product} />
      <ProductRow title="Nhà mình có cần thêm?" products={related} />
      <RecentlyViewed currentSlug={product.slug} />
    </Container>
  );
}
