import React from 'react';
import { SkipLink } from '@/components/layout/skip-link';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { CategoryMenu } from '@/components/layout/category-menu';
import { MobileBottomBar } from '@/components/layout/mobile-bottom-bar';
import { fetchPublicCategories } from '@/features/catalog/data/catalog-api';
import { getServerAuthUser } from '@/lib/auth/server';
import { getShopContact } from '@/lib/config/shop';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, categories] = await Promise.all([
    getServerAuthUser(),
    fetchPublicCategories(),
  ]);
  const contact = getShopContact();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <>
      <SkipLink />
      <SiteHeader contact={contact} isAdmin={isAdmin} />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 flex-col focus:outline-none"
      >
        {children}
      </main>
      <SiteFooter />
      <CategoryMenu
        categories={categories}
        contact={contact}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
      />
      <MobileBottomBar callHref={contact.callHref} />
    </>
  );
}
