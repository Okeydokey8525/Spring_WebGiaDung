import React from 'react';
import Link from 'next/link';
import { GoodsArt, pickGoodsArt } from '@/components/brand/goods-art';
import { BuyButtons, seeButton } from '@/features/cart/components/buy-buttons';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import { formatStartingPrice, formatVND } from '@/lib/format-currency';
import { pictureAt } from '@/lib/picture-size';

const linkFocus =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

export function NewArrivals({
  products,
}: {
  products: PublicProductSummary[];
}) {
  return (
    <section className="lg:pt-2">
      <h2 className="font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
        Hàng mới về
      </h2>

      <ul className="mt-2">
        {products.map((product) => {
          const href = `/products/${product.slug}`;
          const canBuy =
            product.inStock !== false &&
            Boolean(product.priceRange && product.priceRange.minPrice > 0);

          return (
            <li
              key={product.id}
              data-mon
              className="group/hang grid grid-cols-[116px_1fr] items-center gap-3.5 border-b-2 border-[var(--color-brand-soft)] py-3 lg:grid-cols-[132px_1fr]"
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
                    data-anh-mon
                    src={pictureAt(product.thumbnail.url, 600)}
                    alt=""
                    width={132}
                    height={132}
                    loading="lazy"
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
                    className={`line-clamp-2 rounded-sm text-[17px] font-medium leading-[1.3] hover:underline ${linkFocus}`}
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
                <div className="mt-2 max-w-[260px]">
                  {canBuy ? (
                    <BuyButtons
                      slug={product.slug}
                      productName={product.name}
                    />
                  ) : (
                    <Link
                      href={href}
                      aria-label={
                        product.inStock === false
                          ? `${product.name}: tạm hết hàng, xem chi tiết`
                          : `Xem ${product.name}`
                      }
                      className={seeButton}
                    >
                      {product.inStock === false ? 'Tạm hết' : 'Xem'}
                    </Link>
                  )}
                </div>
              </div>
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
