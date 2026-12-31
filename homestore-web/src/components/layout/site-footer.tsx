import React from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui';
import { SHOP_NAME, type ShopInfo, spacedPhone } from '@/lib/config/shop';
import { fetchPublicPolicies } from '@/features/shop/data/public-policies';
import { shopPolicies } from '@/features/shop/model/shop-policies';

const footerLink =
  'inline-flex min-h-11 items-center text-white/90 hover:text-[var(--color-sun)] hover:underline focus-visible:outline-2';
const sectionTitle = 'font-bold text-white';

export async function SiteFooter({ shop }: { shop: ShopInfo }) {
  const policies = await fetchPublicPolicies();
  const settings = shop.footer;
  const tagline = settings ? settings.tagline : 'Đồ dùng trong nhà, giao tận nơi.';
  const extraLinks = (settings?.links ?? []).filter(({ url }) => {
    if (!url.startsWith('/')) return true;
    const path = new URL(url, 'https://shop.invalid').pathname.replace(/\/+$/, '');
    const policy = Object.values(shopPolicies).find((item) => item.href === path);
    if (policy) return policies.some(({ kind }) => shopPolicies[kind].href === path);
    return shop.isOrderingOpen || !['/cart', '/checkout'].includes(path);
  });
  const maps = shop.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`
    : null;

  return (
    <footer className="bg-[var(--color-brand-hover)] pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-9 text-white lg:pb-7 lg:pt-12">
      <Container>
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-10">
          <div className="col-span-2 lg:col-span-1">
            <Link
              href="/"
              className="font-editorial text-3xl font-extrabold leading-none hover:underline"
            >
              {SHOP_NAME}
            </Link>
            {tagline && <p className="mt-3 text-white/85">{tagline}</p>}
          </div>
          <nav aria-label="Khám phá cuối trang">
            <h2 className={sectionTitle}>{settings?.exploreTitle || 'Khám phá'}</h2>
            <ul className="mt-1">
              <li>
                <Link href="/products" className={footerLink}>
                  Tất cả các món
                </Link>
              </li>
              <li>
                <Link href="/news" className={footerLink}>
                  Tin tức
                </Link>
              </li>
              {shop.isOrderingOpen && (
                <li>
                  <Link href="/cart" className={footerLink}>
                    Giỏ hàng
                  </Link>
                </li>
              )}
            </ul>
          </nav>
          <nav aria-label="Hỗ trợ cuối trang">
            <h2 className={sectionTitle}>{settings?.helpTitle || 'Hỗ trợ mua hàng'}</h2>
            <ul className="mt-1">
              {policies.map(({ kind }) => (
                <li key={kind}><Link href={shopPolicies[kind].href} className={footerLink}>{shopPolicies[kind].title}</Link></li>
              ))}
              <li>
                <Link href="/orders" className={footerLink}>
                  Tra cứu đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/account/orders" className={footerLink}>
                  Lịch sử đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/account" className={footerLink}>
                  Tài khoản
                </Link>
              </li>
            </ul>
          </nav>
          <section>
            <h2 className={sectionTitle}>{settings?.contactTitle || 'Liên hệ'}</h2>
            <ul className="mt-1">
              <li>
                <Link href="/#nhan-shop" className={footerLink}>
                  Nhắn cho shop
                </Link>
              </li>
              {shop.phone && (
                <li>
                  <a className={footerLink} href={`tel:${shop.phone}`}>
                    {spacedPhone(shop.phone)}
                  </a>
                </li>
              )}
              {shop.zalo && (
                <li>
                  <a
                    className={footerLink}
                    href={`https://zalo.me/${shop.zalo}`}
                  >
                    Nhắn Zalo
                  </a>
                </li>
              )}
              {shop.messengerUrl && (
                <li>
                  <a className={footerLink} href={shop.messengerUrl}>
                    Nhắn Messenger
                  </a>
                </li>
              )}
              {settings?.facebookUrl && (
                <li><a className={footerLink} href={settings.facebookUrl}>Trang Facebook</a></li>
              )}
              {settings?.supportEmail && (
                <li><a className={`${footerLink} break-all`}
                  href={`mailto:${encodeURIComponent(settings.supportEmail).replace('%40', '@')}`}>{settings.supportEmail}</a></li>
              )}
              {shop.openingHours && (
                <li className="pt-2 text-white/85">{shop.openingHours}</li>
              )}
            </ul>
          </section>
        </div>
        {maps && (
          <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/25 p-4">
            <div>
              <h2 className={sectionTitle}>Ghé cửa hàng</h2>
              <p className="mt-1 text-white/85">{shop.address}</p>
            </div>
            <a
              href={maps}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-sun)] px-4 font-bold text-[var(--color-brand-hover)]"
            >
              Xem trên bản đồ
            </a>
          </section>
        )}
        {extraLinks.length > 0 && (
          <nav aria-label="Liên kết bổ sung" className="mt-5 flex flex-wrap gap-x-5">
            {extraLinks.map(({ label, url }, index) => (
              <Link key={`${url}-${index}`} href={url} className={footerLink}>{label}</Link>
            ))}
          </nav>
        )}
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 border-t border-white/25 pt-4 text-sm text-white/85">
          <span>© {SHOP_NAME}</span>
          {shop.ownerName && <span>{shop.ownerName}</span>}
          {shop.taxCode && <span>Mã số thuế {shop.taxCode}</span>}
        </div>
      </Container>
    </footer>
  );
}
