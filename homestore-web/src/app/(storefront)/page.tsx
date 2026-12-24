import React from 'react';
import type { Metadata } from 'next';
import { ContactBand } from '@/components/home/contact-band';
import { NeedTiles } from '@/components/home/need-tiles';
import { NewArrivals } from '@/components/home/new-arrivals';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { fetchArticles } from '@/features/articles/data/public-articles';
import { ShopBanners } from '@/features/banners/components/shop-banners';
import { fetchPublicBanners } from '@/features/banners/data/public-banners';
import {
  fetchPublicCategories,
  fetchPublicProducts,
} from '@/features/catalog/data/catalog-api';
import { ForReturningCustomer } from '@/features/product-detail/components/recently-viewed';
import { SaleSection } from '@/features/promotions/components/sale-section';
import {
  fetchReducedGoods,
  fetchRunningPromotions,
} from '@/features/promotions/data/public-promotions';
import { fetchShopContact } from '@/features/shop/data/public-shop';
import { SHOP_NAME } from '@/lib/config/shop';
import { pageInfo } from '@/lib/seo';
import { cn } from '@/lib/utils/cn';

const TITLE = `${SHOP_NAME}: đồ dùng trong nhà, giao tận nơi`;

export const metadata: Metadata = {
  ...pageInfo({
    title: TITLE,
    description:
      'Đồ bếp, chăn, tất, đồ dọn dẹp, bánh kẹo. Xem giá và đặt hàng ngay trên web.',
    path: '/',
  }),
  title: { absolute: TITLE },
};

const NEW_ARRIVAL_COUNT = 5;
const NEWS_COUNT = 3;

export default async function Home() {
  const [banners, reduced, promotions, categories, newest, news, contact] =
    await Promise.all([
      fetchPublicBanners(),
      fetchReducedGoods(),
      fetchRunningPromotions(),
      fetchPublicCategories(),
      fetchPublicProducts({ page: 0, size: NEW_ARRIVAL_COUNT }),
      fetchArticles({ size: NEWS_COUNT }),
      fetchShopContact(),
    ]);
  const hasProducts = newest.items.length > 0;

  return (
    <>
      <Container>
        <ShopBanners banners={banners} />
        <SaleSection
          goods={reduced.items}
          total={reduced.total}
          promotions={promotions}
        />
      </Container>

      <Container
        className={cn(
          'pb-9 lg:pb-14',
          hasProducts &&
            'lg:grid lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-11'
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

      <Container>
        <ForReturningCustomer />
        {news && news.items.length > 0 && (
          <section className="pb-12 lg:pb-16">
            <h2 className="mb-4 font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
              Tin tức
            </h2>
            <ArticleCards articles={news.items} />
          </section>
        )}
      </Container>

      <ContactBand contact={contact} />
    </>
  );
}
