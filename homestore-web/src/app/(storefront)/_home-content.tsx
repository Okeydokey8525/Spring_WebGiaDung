import React from 'react';
import { BestSellers } from '@/components/home/best-sellers';
import { CategoryBlock } from '@/components/home/category-block';
import { ContactBand } from '@/components/home/contact-band';
import { GoodsRail } from '@/components/home/goods-rail';
import { NeedTiles } from '@/components/home/need-tiles';
import { NewArrivals } from '@/components/home/new-arrivals';
import { QuickCategories } from '@/components/home/quick-categories';
import { Container } from '@/components/ui';
import { ArticleCards } from '@/features/articles/components/article-cards';
import { fetchArticles } from '@/features/articles/data/public-articles';
import { ShopBanners } from '@/features/banners/components/shop-banners';
import { fetchPublicBanners } from '@/features/banners/data/public-banners';
import { GoodsCard } from '@/features/catalog/components/goods-card';
import {
  fetchGoodsOf,
  fetchPublicCategories,
  fetchPublicProducts,
} from '@/features/catalog/data/catalog-api';
import { splitGroups } from '@/features/catalog/model/home-groups';
import { CustomerFeedback } from '@/features/feedback/customer-feedback';
import type { PublicProductSummary } from '@/features/catalog/model/public-product';
import {
  fetchHomeLayout,
  type HomeSection,
} from '@/features/home/data/home-api';
import { ForReturningCustomer } from '@/features/product-detail/components/recently-viewed';
import { SaleSection } from '@/features/promotions/components/sale-section';
import {
  fetchReducedGoods,
  fetchRunningPromotions,
} from '@/features/promotions/data/public-promotions';
import { fetchShopContact } from '@/features/shop/data/public-shop';
import { SHOP_NAME } from '@/lib/config/shop';
import { cn } from '@/lib/utils/cn';

export const HOME_TITLE = `${SHOP_NAME}: đồ dùng trong nhà, giao tận nơi`;

const NEW_ARRIVAL_COUNT = 5;
const GOODS_IN_BLOCK = 10;
const NEWS_COUNT = 3;

export async function HomeContent({ preview }: {
  preview?: { sections: HomeSection[]; groups: number[] };
}) {
  const [
    banners,
    layout,
    reduced,
    promotions,
    categories,
    newest,
    news,
    contact,
  ] = await Promise.all([
    fetchPublicBanners(),
    fetchHomeLayout(),
    fetchReducedGoods(),
    fetchRunningPromotions(),
    fetchPublicCategories(),
    fetchPublicProducts({ page: 0, size: NEW_ARRIVAL_COUNT }),
    fetchArticles({ size: NEWS_COUNT }),
    fetchShopContact(),
  ]);
  const hasProducts = newest.items.length > 0;
  const order = preview?.sections ?? layout.sections;
  const { blocks, others } = splitGroups(categories, preview?.groups ?? layout.blockCategoryIds);
  const goodsOfBlocks = await Promise.all(
    blocks.map(({ slug }) => fetchGoodsOf(slug, GOODS_IN_BLOCK))
  );

  const sections: Record<HomeSection, React.ReactNode> = {
    QUICK_CATEGORIES: <QuickCategories categories={categories} />,
    DISCOUNTS: <SaleSection goods={reduced.items} promotions={promotions} />,
    BEST_SELLERS: (
      <BestSellers
        day={soldRow(layout.soldToday ?? [], 'Hàng bán chạy hôm nay')}
        week={soldRow(layout.soldThisWeek, 'Hàng bán chạy 7 ngày qua')}
        month={soldRow(layout.soldThisMonth, 'Hàng bán chạy 30 ngày qua')}
      />
    ),
    NEEDS: (
      <div
        className={cn(
          'grid gap-9',
          hasProducts && 'lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-11'
        )}
      >
        <section>
          <h1 className="text-balance font-editorial text-[34px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-[50px]">
            Hôm nay nhà mình cần gì?
          </h1>
          <NeedTiles categories={others.length > 0 ? others : categories} />
        </section>
        {hasProducts && <NewArrivals products={newest.items} />}
      </div>
    ),
    GROUPS: blocks.map((category, index) => (
      <CategoryBlock
        key={category.id}
        category={category}
        goods={goodsOfBlocks[index]}
      />
    )),
    VIEWED: <ForReturningCustomer />,
    NEWS: (
      <>
        {!preview && <CustomerFeedback />}
        {news && news.items.length > 0 && (
          <section className="mt-9 lg:mt-14">
            <h2 className="mb-4 font-editorial text-[29px] font-extrabold leading-[1.08] text-[var(--color-brand)] lg:text-4xl">
              Tin tức
            </h2>
            <ArticleCards articles={news.items} />
          </section>
        )}
      </>
    ),
  };

  return (
    <>
      {/* Phần nào thiếu dữ liệu thì không vẽ gì, khoảng cách do khung này giữ nên không để lại chỗ trống. */}
      <Container className="flex flex-col gap-9 pb-12 pt-4 lg:gap-14 lg:pb-16 lg:pt-6">
        {!order.includes('NEEDS') && (
          <h1 className="sr-only">{HOME_TITLE}</h1>
        )}
        <ShopBanners banners={banners} />
        {order.map((section) => (
          <React.Fragment key={section}>{sections[section]}</React.Fragment>
        ))}
        {!preview && !order.includes('NEWS') && <CustomerFeedback />}
      </Container>

      <ContactBand contact={contact} />
    </>
  );
}

function soldRow(goods: PublicProductSummary[], label: string) {
  if (goods.length === 0) return null;
  return (
    <GoodsRail label={label} allHref="/products?sort=best-selling">
      {goods.map((product, index) => (
        <GoodsCard
          key={product.id}
          product={product}
          // Nằm dưới màn hình đầu, ảnh tải sau.
          position={index + 4}
          headingLevel="h3"
        />
      ))}
    </GoodsRail>
  );
}
