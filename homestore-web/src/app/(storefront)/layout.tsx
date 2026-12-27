import React from 'react';
import { SkipLink } from '@/components/layout/skip-link';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { CategoryMenu } from '@/components/layout/category-menu';
import { MobileBottomBar } from '@/components/layout/mobile-bottom-bar';
import { SupportButton } from '@/components/layout/support-button';
import { fetchPublicCategories } from '@/features/catalog/data/catalog-api';
import { getServerAuthUser } from '@/lib/auth/server';
import { worksForShop } from '@/lib/auth/types';
import { OrderingProvider } from '@/features/shop/context/ordering-context';
import { fetchReducedGoods } from '@/features/promotions/data/public-promotions';
import { fetchShop } from '@/features/shop/data/public-shop';
import { contactOf } from '@/lib/config/shop';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, categories, shop, reduced] = await Promise.all([
    getServerAuthUser(),
    fetchPublicCategories(),
    fetchShop(),
    fetchReducedGoods(),
  ]);
  const hasSale = reduced.total > 0;
  const contact = contactOf(shop);
  const isAdmin = user !== null && worksForShop(user);

  return (
    <OrderingProvider isOpen={shop.isOrderingOpen}>
      <SkipLink />
      <SiteHeader
        contact={contact}
        hasSale={hasSale}
        isAdmin={isAdmin}
        isOrderingOpen={shop.isOrderingOpen}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col focus:outline-none"
      >
        {children}
      </main>
      <SiteFooter shop={shop} />
      <CategoryMenu
        categories={categories}
        contact={contact}
        hasSale={hasSale}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
      />
      <SupportButton contact={contact} />
      <MobileBottomBar contact={contact} isOrderingOpen={shop.isOrderingOpen} />
    </OrderingProvider>
  );
}
