import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import { CheckoutForm } from '@/features/checkout/components/checkout-form';

export const metadata: Metadata = {
  title: 'Thanh toán đơn hàng | HomeStore',
  description: 'Thanh toán đơn hàng nhanh chóng, an toàn tại HomeStore.',
};

export default function CheckoutPage() {
  return (
    <Section className="bg-[var(--color-canvas)] py-10 lg:py-16">
      <Container>
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-brand)]">
            Thủ tục mua sắm
          </p>
          <h1 className="font-editorial text-3xl font-bold text-[var(--color-brand-hover)] sm:text-4xl">
            Thanh toán đơn hàng
          </h1>
        </div>

        <CheckoutForm />
      </Container>
    </Section>
  );
}
