import React from 'react';
import { Container } from '@/components/ui';

const block = 'rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]';

export default function ProductLoading() {
  return (
    <Container className="pb-12 pt-[54px] lg:pb-16 lg:pt-[68px]">
      <p role="status" className="sr-only">
        Đang tải món hàng
      </p>
      <div
        aria-hidden="true"
        className="grid gap-5 motion-safe:animate-pulse lg:grid-cols-[1fr_1.05fr] lg:gap-12"
      >
        <div className={`aspect-[4/3] lg:aspect-square ${block}`} />
        <div>
          <div className={`h-8 w-4/5 ${block}`} />
          <div className={`mt-4 h-11 w-1/2 ${block}`} />
          <div className={`mt-8 h-14 w-full max-w-xl ${block}`} />
        </div>
      </div>
    </Container>
  );
}
