import React from 'react';
import type { PublicProductDetail } from '@/features/catalog/model/public-product';
import { formatWeight } from '@/lib/format-weight';
import { pictureAt } from '@/lib/picture-size';
import { readIntroduction } from '../model/introduction';
import { ReadMore } from './read-more';
import { SpecIcon } from './spec-icon';

const headingClass =
  'text-balance font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl';
const focusRing =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)]';

/** Ít hơn chừng này thì để cả vào bảng, ô lớn lẻ loi trông như thiếu. */
const FEWEST_BOXES = 3;
const MOST_BOXES = 6;
const FEWEST_HEADINGS = 3;

const orderingSteps = [
  'Đặt trên web, không cần tạo tài khoản.',
  'Shop gọi lại xác nhận đơn và báo phí ship trước khi gửi.',
  'Nhận hàng rồi trả tiền, hoặc chuyển khoản trước.',
];

const contactSteps = [
  'Gọi hoặc nhắn shop, nói tên món cần mua.',
  'Shop báo còn hàng không và phí ship trước khi gửi.',
  'Nhận hàng rồi trả tiền, hoặc chuyển khoản trước.',
];

interface Fact {
  label: string;
  value: string;
}

function formatSize({
  lengthCm,
  widthCm,
  heightCm,
}: PublicProductDetail): string {
  const sides = [
    lengthCm && `dài ${lengthCm}`,
    widthCm && `rộng ${widthCm}`,
    heightCm && `cao ${heightCm}`,
  ].filter(Boolean);
  return sides.length > 0 ? `${sides.join(', ')} cm` : '';
}

/** Những phần dưới ảnh. Phần nào shop chưa ghi gì thì không hiện. */
export function ProductDetailInfo({
  product,
  promises,
  isOrderingOpen,
  hasContact,
}: {
  product: PublicProductDetail;
  promises: string[];
  isOrderingOpen: boolean;
  hasContact: boolean;
}) {
  const buyingSteps = isOrderingOpen
    ? orderingSteps
    : hasContact
      ? contactSteps
      : [];

  return (
    <div className="grid gap-10 lg:gap-12">
      {promises.length > 0 && (
        <section>
          <h2 className={headingClass}>Shop cam kết</h2>
          <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {promises.map((promise) => (
              <li key={promise} className="flex gap-3">
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-[var(--color-success)]"
                >
                  <path d="m4 12.500 5.500 5.500L20 6.500" />
                </svg>
                <span className="min-w-0 break-words font-medium">
                  {promise}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Specs product={product} />
      {product.description && <Introduction text={product.description} />}

      {buyingSteps.length > 0 && (
        <section className="rounded-[var(--radius-surface)] bg-[var(--color-accent-warm)] p-5 lg:p-7">
          <h2 className={headingClass}>Mua thế nào</h2>
          <ol className="mt-4 grid gap-3.5">
            {buyingSteps.map((step, index) => (
              <li
                key={step}
                className="grid grid-cols-[36px_1fr] items-start gap-3"
              >
                <span
                  aria-hidden="true"
                  className="grid h-9 w-9 place-items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] font-editorial text-xl font-bold text-white"
                >
                  {index + 1}
                </span>
                <span className="pt-1.5 leading-snug">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function Specs({ product }: { product: PublicProductDetail }) {
  const variants = product.variants ?? [];
  const size = formatSize(product);
  const specs: Fact[] = product.attributes
    .filter(({ values }) => values.length > 0)
    .map(({ name, values }) => ({
      label: name,
      value: values.map((v) => v.value).join(', '),
    }));
  const known: Fact[] = [
    ...specs,
    ...(product.brand ? [{ label: 'Hãng', value: product.brand.name }] : []),
    ...(variants.length === 1 && variants[0].title !== product.name
      ? [{ label: 'Loại', value: variants[0].title }]
      : []),
    // Số đo và cân nặng ở đây là của gói hàng, dùng tính phí ship.
    ...(size ? [{ label: 'Cỡ gói hàng', value: size }] : []),
    ...(product.weightGrams
      ? [{ label: 'Nặng cả hộp', value: formatWeight(product.weightGrams) }]
      : []),
  ];
  // Chỉ có mỗi mã hàng thì chưa phải thông số.
  if (known.length === 0) return null;
  const facts: Fact[] = [
    ...known,
    ...(variants.length > 0
      ? [{ label: 'Mã hàng', value: variants.map(({ sku }) => sku).join(', ') }]
      : []),
  ];

  const boxes = specs.length >= FEWEST_BOXES ? specs.slice(0, MOST_BOXES) : [];
  const table = (
    <dl>
      {facts.map(({ label, value }) => (
        <div
          key={label}
          className="grid grid-cols-[7.5rem_1fr] gap-3 border-b-2 border-[var(--color-brand-soft)] py-3 last:border-b-0"
        >
          <dt className="break-words text-[var(--color-muted)]">{label}</dt>
          <dd className="min-w-0 break-words font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <section>
      <h2 className={headingClass}>Thông số</h2>
      {boxes.length === 0 ? (
        <div className="mt-2">{table}</div>
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {boxes.map(({ label, value }) => (
              <li
                key={label}
                className="min-w-0 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] p-3.5"
              >
                <SpecIcon name={label} />
                <p className="mt-2 break-words text-[15px]">{label}</p>
                <p className="break-words font-bold leading-snug">{value}</p>
              </li>
            ))}
          </ul>
          <details className="group mt-3 rounded-[var(--radius-control)] border-2 border-[var(--color-brand-soft)]">
            <summary
              className={`flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius-control)] px-4 font-bold text-[var(--color-brand)] [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              Bảng thông số, {facts.length} mục
              <span
                aria-hidden="true"
                className="text-2xl leading-none transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="px-4 pb-1">{table}</div>
          </details>
        </>
      )}
    </section>
  );
}

function Introduction({ text }: { text: string }) {
  const blocks = readIntroduction(text);
  if (blocks.length === 0) return null;
  const headings = blocks.filter((block) => 'heading' in block);

  return (
    <section>
      <h2 className={headingClass}>Về món này</h2>
      <ReadMore>
        {headings.length >= FEWEST_HEADINGS && (
          <nav
            aria-label="Mục lục"
            className="mt-4 rounded-[var(--radius-control)] bg-[var(--color-surface-subtle)] px-4 py-2"
          >
            <ul>
              {headings.map(({ id, heading }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline underline-offset-4 ${focusRing}`}
                  >
                    {heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="mt-4 grid max-w-[68ch] gap-4 pb-1 text-[17px] leading-relaxed">
          {blocks.map((block, index) =>
            'heading' in block ? (
              <h3
                key={index}
                id={block.id}
                className="mt-2 scroll-mt-28 break-words text-xl font-bold leading-snug text-[var(--color-brand-hover)]"
              >
                {block.heading}
              </h3>
            ) : 'paragraph' in block ? (
              <p key={index} className="whitespace-pre-line break-words">
                {block.paragraph}
              </p>
            ) : (
              <figure key={index}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pictureAt(block.url, 600)}
                  srcSet={`${pictureAt(block.url, 600)} 600w, ${pictureAt(block.url, 1200)} 1200w`}
                  sizes="(min-width: 1024px) 590px, 100vw"
                  alt={block.caption}
                  loading="lazy"
                  className="max-h-[80vh] max-w-full rounded-[var(--radius-surface)]"
                />
                {block.caption && (
                  <figcaption className="mt-1.5 break-words text-base text-[var(--color-muted)]">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )
          )}
        </div>
      </ReadMore>
    </section>
  );
}
