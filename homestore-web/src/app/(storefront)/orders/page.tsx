import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import { OrderLookup } from '@/features/order/components/order-lookup';

export const metadata: Metadata = {
  title: 'Tra cứu đơn hàng',
  robots: { index: false },
};

export default function OrderLookupPage() {
  return (
    <Section className="bg-[var(--color-canvas)] py-10 lg:py-16">
      <Container>
        <OrderLookup />
      </Container>
    </Section>
  );
}
