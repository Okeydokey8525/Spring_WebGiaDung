import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import { CartView } from '@/features/cart/components/cart-view';

export const metadata: Metadata = {
  title: 'Giỏ hàng | HomeStore',
  description: 'Giỏ hàng mua sắm tại HomeStore.',
};

export default function CartPage() {
  return (
    <Section className="bg-[var(--color-canvas)] py-10 lg:py-16">
      <Container>
        <div className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-brand)]">
            Mua sắm
          </p>
          <h1 className="font-editorial text-3xl font-bold text-[var(--color-brand-hover)] sm:text-4xl">
            Giỏ hàng của bạn
          </h1>
        </div>

        <CartView />
      </Container>
    </Section>
  );
}
