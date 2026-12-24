import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Phudu } from 'next/font/google';
import './globals.css';
import { SHOP_NAME } from '@/lib/config/shop';
import { absoluteUrl, siteUrl } from '@/lib/seo';
import { CartProvider } from '@/features/cart/context/cart-context';
import { WishlistProvider } from '@/features/wishlist/context/wishlist-context';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-be-vietnam-pro',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const phudu = Phudu({
  variable: '--font-phudu',
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl('/')),
  robots: siteUrl ? undefined : { index: false, follow: false },
  title: { default: SHOP_NAME, template: `%s | ${SHOP_NAME}` },
  description:
    'Đồ dùng trong nhà, giao tận nơi: đồ bếp, chăn, tất, đồ dọn dẹp, bánh kẹo.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${phudu.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <CartProvider>
          <WishlistProvider>{children}</WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
