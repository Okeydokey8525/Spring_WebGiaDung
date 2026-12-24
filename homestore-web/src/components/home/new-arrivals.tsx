import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { QuickAddButton } from '@/features/cart/components/quick-add-button';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { formatStartingPrice, formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

const linkFocus =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

export function NewArrivals({ products }: { products: PublicProductSummary[] }) {
  return (
    <section className="pt-9 lg:pt-11">
      <h2 className="font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
        Hàng mới về
      </h2>

      <ul className="mt-2">
        {products.map((product) => {
          const href = `/products/${product.slug}`;
          const canAdd =
            product.inStock !== false &&
            !product.hasVariants &&
            Boolean(product.priceRange && product.priceRange.minPrice > 0);

          return (
            <li
              key={product.id}
              className="group/hang grid grid-cols-[96px_1fr_auto] items-center gap-3.5 border-b-2 border-[var(--color-brand-soft)] py-[11px]"
            >
              <Link
                href={href}
                tabIndex={-1}
                aria-hidden="true"
                className="grid aspect-square place-items-center overflow-hidden rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] group-even/hang:bg-[var(--color-accent-warm)]"
              >
                {product.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pictureAt(product.thumbnail.url, 200)}
                    alt=""
                    width={96}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <GoodsArt
                    name={pickGoodsArt(product.name, product.category?.name)}
                    className="h-[74%] w-[74%]"
                  />
                )}
              </Link>

              <div className="min-w-0">
                <h3>
                  <Link
                    href={href}
                    className={`block rounded-sm text-[17px] font-medium leading-[1.3] hover:underline ${linkFocus}`}
                  >
                    {product.name}
                  </Link>
                </h3>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-editorial text-[25px] font-bold leading-[1.1] text-[var(--color-price)]">
                    {formatStartingPrice(product.priceRange)}
                  </span>
                  {product.priceRange?.minCompareAtPrice &&
                  product.priceRange.minCompareAtPrice >
                    product.priceRange.minPrice ? (
                    <s className="text-[15px] text-[var(--color-muted)]">
                      <span className="sr-only">Giá cũ </span>
                      {formatVND(product.priceRange.minCompareAtPrice)}
                    </s>
                  ) : null}
                </p>
              </div>

              {canAdd ? (
                <QuickAddButton slug={product.slug} productName={product.name} />
              ) : (
                <Link
                  href={href}
                  aria-label={
                    product.inStock === false
                      ? `${product.name}: tạm hết hàng, xem chi tiết`
                      : `Xem ${product.name}`
                  }
                  className={`inline-flex min-h-12 items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] px-3.5 font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${linkFocus}`}
                >
                  {product.inStock === false
                    ? 'Tạm hết'
                    : product.hasVariants
                      ? 'Chọn loại'
                      : 'Xem'}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      <Link
        href="/products"
        className={`mt-[18px] flex min-h-[52px] items-center justify-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] font-bold text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] ${linkFocus}`}
      >
        Xem tất cả hàng mới
      </Link>
    </section>
  );
}
