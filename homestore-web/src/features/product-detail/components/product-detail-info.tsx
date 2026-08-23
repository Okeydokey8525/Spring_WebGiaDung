import React from 'react';
import type { ProductDetailItem } from './product-detail-summary';
import type { PublicProductDetail } from '@/features/catalog/model/public-product';
import { Section, Container } from '@/components/ui';

interface ProductDetailInfoProps {
  item: ProductDetailItem;
}

function isPublicProductDetail(
  item: ProductDetailItem
): item is PublicProductDetail {
  return typeof (item as PublicProductDetail).category === 'object';
}

export function ProductDetailInfo({ item }: ProductDetailInfoProps) {
  const isPublic = isPublicProductDetail(item);
  const categoryName = isPublic ? item.category?.name : item.categoryLabel;
  const brandName = isPublic ? item.brand?.name : undefined;
  const description = isPublic
    ? item.description || item.shortDescription
    : item.shortDescription;
  const attributes = isPublic ? item.attributes : [];

  return (
    <Section className="border-y border-[var(--color-border)] bg-[var(--color-surface)] py-14 lg:py-16">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-brand)]">
              Chi tiết
            </p>
            <h2 className="font-editorial text-3xl font-semibold tracking-tight text-[var(--color-brand-hover)]">
              Thông tin sản phẩm
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[var(--color-muted)]">
              Các thông số kỹ thuật và thông tin chi tiết được cập nhật đầy đủ
              và chính xác từ hệ thống.
            </p>
          </div>

          <dl className="overflow-hidden rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-canvas)]">
            <div className="grid gap-2 border-b border-[var(--color-border)] p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt className="text-sm font-semibold text-[var(--color-muted)]">
                Danh mục
              </dt>
              <dd className="font-semibold text-[var(--color-primary)]">
                {categoryName ?? '—'}
              </dd>
            </div>

            {brandName && (
              <div className="grid gap-2 border-b border-[var(--color-border)] p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
                <dt className="text-sm font-semibold text-[var(--color-muted)]">
                  Thương hiệu
                </dt>
                <dd className="font-semibold text-[var(--color-primary)]">
                  {brandName}
                </dd>
              </div>
            )}

            {attributes &&
              attributes.length > 0 &&
              attributes.map((attr) => (
                <div
                  key={attr.id}
                  className="grid gap-2 border-b border-[var(--color-border)] p-5 sm:grid-cols-[10rem_1fr] sm:gap-6"
                >
                  <dt className="text-sm font-semibold text-[var(--color-muted)]">
                    {attr.name}
                  </dt>
                  <dd className="font-semibold text-[var(--color-primary)]">
                    {attr.values.map((v) => v.value).join(', ')}
                  </dd>
                </div>
              ))}

            <div className="grid gap-2 p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt className="text-sm font-semibold text-[var(--color-muted)]">
                Mô tả
              </dt>
              <dd className="whitespace-pre-line leading-7 text-[var(--color-primary)]">
                {description}
              </dd>
            </div>
          </dl>
        </div>
      </Container>
    </Section>
  );
}
