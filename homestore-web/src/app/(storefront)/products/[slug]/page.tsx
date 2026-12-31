import React, { cache, Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/layout/breadcrumb';
import { JsonLd } from '@/components/seo/json-ld';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { fetchArticles } from '@/features/articles/data/public-articles';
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
import {
  FromCart,
  RecentlyViewed,
} from '@/features/product-detail/components/recently-viewed';
import { CustomerFeedback } from '@/features/feedback/customer-feedback';
import { fetchShop } from '@/features/shop/data/public-shop';
import { contactOf, hasContact } from '@/lib/config/shop';
import { pictureToShare } from '@/lib/picture-size';
import { absoluteUrl, pageInfo } from '@/lib/seo';

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ loai?: string | string[]; from?: string | string[] }>;
}

/** Mỗi hàng 4 món: một hàng cùng loại, một hàng dùng kèm. */
const ROW = 4;
const NEWS = 3;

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
    picture: picture && pictureToShare(picture),
  });
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const { loai, from } = await searchParams;
  const related = fetchRelatedProducts(slug, ROW * 3);
  const [product, categories, shop] = await Promise.all([
    getProduct(slug),
    fetchPublicCategories(),
    fetchShop(),
  ]);
  if (!product) notFound();

  const path = findCategoryPath(categories, product.category?.slug);
  // Danh mục con thường chỉ vài món (thớt), nên tính cả nhóm lớn. API đã xếp món cùng danh mục con lên trước.
  const isSameKind = (item: PublicProductSummary) =>
    path.length > 0 &&
    findCategoryPath(categories, item.category?.slug)[0]?.id === path[0].id;

  return (
    <Container className="pb-12 pt-1.5 lg:pb-16 lg:pt-4">
      <JsonLd data={productJsonLd(product, absoluteUrl)} />
      <Breadcrumb
        links={[
          { href: '/', label: 'Trang chủ' },
          ...path.map((category) => ({
            href: categoryHref(category.slug),
            label: category.name,
          })),
        ]}
      />
      <ProductDetailClient
        key={product.id}
        product={product}
        contact={contactOf(shop)}
        linkedVariantId={Number(loai) || undefined}
      >
        <ProductDetailInfo
          product={product}
          promises={shop.promises}
          isOrderingOpen={shop.isOrderingOpen}
          hasContact={hasContact(contactOf(shop))}
        />
      </ProductDetailClient>
      <div className="mt-9">
        <CustomerFeedback slug={product.slug} />
      </div>
      <Suspense><RelatedRow title="Món tương tự" products={related} matches={isSameKind} /></Suspense>
      <FromCart currentSlug={product.slug} />
      <Suspense><RelatedRow title="Nhà mình có cần thêm?" products={related} matches={(item) => !isSameKind(item)} /></Suspense>
      <RecentlyViewed currentSlug={product.slug} fromSearch={from === 'search'} />
      {product.category && <Suspense><RelatedNews category={product.category.name} /></Suspense>}
    </Container>
  );
}

async function RelatedRow({ title, products, matches }: {
  title: string;
  products: Promise<PublicProductSummary[]>;
  matches: (product: PublicProductSummary) => boolean;
}) {
  return <ProductRow title={title} products={(await products).filter(matches).slice(0, ROW)} />;
}

async function RelatedNews({ category }: { category: string }) {
  const news = await fetchArticles({ tag: category, size: NEWS });
  if (!news?.items.length) return null;
  return (
    <section className="mt-12 lg:mt-16">
      <h2 className="mb-4 font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
        Tin liên quan
      </h2>
      <ArticleCards articles={news.items} />
    </section>
  );
}
