import type { Metadata } from 'next';
import { Container, Section } from '@/components/ui';
import { OrderLookup } from '@/features/order/components/order-lookup';

interface OrderDetailPageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({ params }: OrderDetailPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  return { title: `Đơn hàng ${orderNumber}`, robots: { index: false } };
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { orderNumber } = await params;

  return (
    <Section className="bg-[var(--color-canvas)] py-10 lg:py-16">
      <Container>
        <OrderLookup orderNumber={orderNumber} />
      </Container>
    </Section>
  );
}
