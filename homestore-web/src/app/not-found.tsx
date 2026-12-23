import Link from 'next/link';
import { SHOP_NAME } from '@/lib/config/shop';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh content-center justify-items-center gap-4 bg-[var(--color-brand)] p-6 text-center text-white">
      <h1 className="text-balance font-editorial text-[38px] font-extrabold leading-[1.05] lg:text-[56px]">
        Không có trang này
      </h1>
      <p>Đường dẫn bị sai hoặc trang đã được gỡ.</p>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-14 items-center rounded-[var(--radius-control)] bg-[var(--color-sun)] px-6 font-bold text-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-3 focus-visible:ring-white"
      >
        Về {SHOP_NAME}
      </Link>
    </main>
  );
}
