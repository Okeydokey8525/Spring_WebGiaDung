import React from 'react';
import { Container } from '@/components/ui';

const block = 'rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)]';

export default function ProductsLoading() {
  return (
    <Container className="pb-12 pt-[50px] lg:pb-16 lg:pt-[60px]">
      <p role="status" className="sr-only">
        Đang tải danh sách món
      </p>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className={`h-[118px] lg:h-[168px] ${block}`} />
        <div className="mt-24 grid grid-cols-2 gap-x-2.5 gap-y-7 md:grid-cols-4 lg:gap-x-4 lg:gap-y-9">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>
              <div className={`aspect-square ${block}`} />
              <div className={`mt-3 h-5 w-4/5 ${block}`} />
              <div className={`mb-3 mt-2 h-6 w-1/2 ${block}`} />
              <div className={`h-12 ${block}`} />
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
