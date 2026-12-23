import React from 'react';
import type { Metadata } from 'next';
import { ContactBand } from '@/components/home/contact-band';
import { NeedTiles } from '@/components/home/need-tiles';
import { NewArrivals } from '@/components/home/new-arrivals';
import { Container } from '@/components/ui';
import {
  fetchPublicCategories,
  fetchPublicProducts,
} from '@/features/catalog/data/catalog-api';
import { SHOP_NAME, getShopContact } from '@/lib/config/shop';
import { cn } from '@/lib/utils/cn';

export const metadata: Metadata = {
  title: { absolute: `${SHOP_NAME}: đồ dùng trong nhà, giao tận nơi` },
};

const NEW_ARRIVAL_COUNT = 5;

export default async function Home() {
  const [categories, newest] = await Promise.all([
    fetchPublicCategories(),
    fetchPublicProducts({ page: 0, size: NEW_ARRIVAL_COUNT }),
  ]);
  const hasProducts = newest.items.length > 0;

  return (
    <>
      <Container
        className={cn(
          'pb-9 lg:pb-14',
          hasProducts && 'lg:grid lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-11'
        )}
      >
        <section className="pt-6 lg:pt-9">
          <h1 className="text-balance font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
            Hôm nay nhà mình cần gì?
          </h1>
          <NeedTiles categories={categories} />
        </section>

        {hasProducts && <NewArrivals products={newest.items} />}
      </Container>

      <ContactBand contact={getShopContact()} />
    </>
  );
}
