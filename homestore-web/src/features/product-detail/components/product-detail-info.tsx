import React from 'react';
import type { PublicProductDetail } from '@/features/catalog/model/public-product';
import { formatWeight } from '@/lib/format-weight';

const headingClass =
  'font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl';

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

export function ProductDetailInfo({
  product,
  isOrderingOpen,
  hasContact,
}: {
  product: PublicProductDetail;
  isOrderingOpen: boolean;
  hasContact: boolean;
}) {
  const buyingSteps = isOrderingOpen
    ? orderingSteps
    : hasContact
      ? contactSteps
      : [];
  const variants = product.variants ?? [];
  const size = formatSize(product);
  const facts = [
    ...(product.brand ? [{ label: 'Hãng', value: product.brand.name }] : []),
    ...product.attributes
      .filter(({ values }) => values.length > 0)
      .map(({ name, values }) => ({
        label: name,
        value: values.map((v) => v.value).join(', '),
      })),
    ...(variants.length === 1 && variants[0].title !== product.name
      ? [{ label: 'Loại', value: variants[0].title }]
      : []),
    ...(size ? [{ label: 'Kích thước', value: size }] : []),
    ...(product.weightGrams
      ? [{ label: 'Cân nặng', value: formatWeight(product.weightGrams) }]
      : []),
    ...(variants.length > 0
      ? [{ label: 'Mã hàng', value: variants.map(({ sku }) => sku).join(', ') }]
      : []),
  ];

  return (
    <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
      <section>
        <h2 className={headingClass}>Về món này</h2>
        {product.description && (
          <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[17px] leading-relaxed">
            {product.description}
          </p>
        )}
        {facts.length > 0 && (
          <dl className="mt-4">
            {facts.map(({ label, value }) => (
              <div
                key={label}
                className="grid grid-cols-[7.5rem_1fr] gap-3 border-b-2 border-[var(--color-brand-soft)] py-3"
              >
                <dt className="text-[var(--color-muted)]">{label}</dt>
                <dd className="break-words font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {buyingSteps.length > 0 && (
        <section className="self-start rounded-[var(--radius-surface)] bg-[var(--color-accent-warm)] p-5 lg:p-7">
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
