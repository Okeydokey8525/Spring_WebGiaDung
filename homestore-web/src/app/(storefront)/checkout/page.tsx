import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import { OrderingClosed } from '@/features/shop/components/ordering-closed';
import { fetchShop } from '@/features/shop/data/public-shop';
import { contactOf } from '@/lib/config/shop';
import { CheckoutForm } from '@/features/checkout/components/checkout-form';
import { readBuyNow } from '@/features/checkout/model/buy-now';

export const metadata: Metadata = {
  title: 'Thanh toán đơn hàng',
  description:
    'Thanh toán đơn hàng nhanh chóng, an toàn tại Gia Dụng Trâm Anh.',
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const buyNow = readBuyNow(await searchParams);
  const shop = await fetchShop();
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
          key={buyNow ? `mua-${buyNow.variantId}` : 'gio'}
          buyNow={buyNow}
        />
      </Container>
    </Section>
  );
}
