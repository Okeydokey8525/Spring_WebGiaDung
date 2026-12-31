import type { Metadata } from 'next';
import Link from 'next/link';
import { Container, Section } from '@/components/ui';
import { OrderingClosed } from '@/features/shop/components/ordering-closed';
import { fetchShop } from '@/features/shop/data/public-shop';
import { fetchPublicPolicies } from '@/features/shop/data/public-policies';
import { shopPolicies } from '@/features/shop/model/shop-policies';
import { contactOf } from '@/lib/config/shop';
import { CheckoutForm } from '@/features/checkout/components/checkout-form';
import { readBuyNow } from '@/features/checkout/model/buy-now';

export const metadata: Metadata = {
  title: 'Thanh toán đơn hàng',
  description:
    'Thanh toán đơn hàng nhanh chóng, an toàn tại Gia Dụng Trâm Ank.',
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const buyNow = readBuyNow(params);
  const lines =
    typeof params.mon === 'string' && params.mon.length <= 9000
      ? params.mon.split(',').map((id) => (/^\d+$/.test(id) ? Number(id) : NaN))
      : [];
  const cartItemIds =
    !buyNow &&
    lines.length <= 500 &&
    lines.every((id) => Number.isSafeInteger(id) && id > 0)
      ? [...new Set(lines)]
      : [];
  const [shop, policies] = await Promise.all([fetchShop(), fetchPublicPolicies()]);
  if (!shop.isOrderingOpen)
    return (
      <Container className="py-8 lg:py-14">
        <OrderingClosed contact={contactOf(shop)} />
      </Container>
    );

  return (
    <Section className="bg-[var(--color-canvas)] py-6 lg:py-10">
      <Container>
        <h1 className="mb-5 font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:mb-8 lg:text-[50px]">
          Đặt hàng
        </h1>

        <CheckoutForm
          key={buyNow ? `mua-${buyNow.variantId}` : cartItemIds.join(',')}
          buyNow={buyNow}
          cartItemIds={cartItemIds}
        />
        {policies.length > 0 && (
          <nav aria-label="Chính sách mua hàng" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {policies.map(({ kind }) => (
              <Link key={kind} href={shopPolicies[kind].href} className="font-medium text-[var(--color-brand)] underline">
                {shopPolicies[kind].title}
              </Link>
            ))}
          </nav>
        )}
      </Container>
    </Section>
  );
}
