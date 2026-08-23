import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Container, Section } from '@/components/ui';
import { fetchOrderByOrderNumber } from '@/features/order/data/order-api';
import { OrderDetailView } from '@/features/order/components/order-detail-view';

interface OrderDetailPageProps {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({
  params,
}: OrderDetailPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  return {
    title: `Đơn hàng #${resolvedParams.orderNumber} | HomeStore`,
    description: `Chi tiết đơn hàng #${resolvedParams.orderNumber} tại HomeStore.`,
  };
}

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const resolvedParams = await params;
  const order = await fetchOrderByOrderNumber(resolvedParams.orderNumber);

  if (!order) {
    notFound();
  }

  return (
    <Section className="bg-[var(--color-canvas)] py-10 lg:py-16">
      <Container>
        <OrderDetailView order={order} />
      </Container>
    </Section>
  );
}
