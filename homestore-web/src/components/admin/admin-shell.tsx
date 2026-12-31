'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CameraIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  MenuIcon,
  ReceiptIcon,
} from '@/components/layout/site-icons';
import { fetchCurrentUser, logoutUser } from '@/lib/auth/client';
import { type AuthUser, worksForShop } from '@/lib/auth/types';
import {
  adminDailyNavigation,
  type AdminNavItem,
  adminOtherNavigation,
  isCurrentAdminPath,
  mayOpen,
  mayOpenPath,
} from '@/lib/config/admin-navigation';
import { SHOP_NAME } from '@/lib/config/shop';
import { cn } from '@/lib/utils/cn';
import { AdminUserProvider } from './admin-user';
import { ChangePasswordForm } from './change-password-form';
import { OrderAlerts } from './order-alerts';

const dailyIcons = {
  '/admin': HomeIcon,
  '/admin/orders': ReceiptIcon,
  '/admin/products/new': CameraIcon,
  '/admin/products': GridIcon,
};

const focusOnDark =
  'focus:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-[var(--color-sun)]';
const barItem = `flex h-[72px] flex-col items-center justify-center gap-[3px] text-[13px] font-semibold leading-tight ${focusOnDark}`;
const sideItem = `flex min-h-12 w-full items-center gap-3 rounded-[var(--radius-control)] px-3.5 text-left text-[17px] font-medium ${focusOnDark}`;

/** Chặn ở đây chỉ để đỡ rối cho người xem; máy chủ tự kiểm tra quyền ở từng yêu cầu. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchCurrentUser().then((found) => isCurrent && setUser(found));
    return () => {
      isCurrent = false;
    };
  }, []);

  if (user === undefined)
    return (
      <p role="status" className="p-6 text-[var(--color-muted)]">
        Đang mở…
      </p>
    );
  if (!user || !worksForShop(user))
    return <OwnerOnly pathname={pathname} isSignedIn={user !== null} />;
  if (user.mustChangePassword)
    return (
      <FirstPassword
        name={user.fullName}
        onDone={() => setUser({ ...user, mustChangePassword: false })}
      />
    );

  const daily = adminDailyNavigation.filter((item) => mayOpen(user, item));

  return (
    <AdminUserProvider value={user}>
      <div className="min-h-dvh bg-white lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden bg-[var(--color-brand-hover)] text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          <Link
            href="/admin"
            className={`px-5 pb-4 pt-5 font-editorial text-[26px] font-extrabold leading-tight ${focusOnDark}`}
          >
            {SHOP_NAME}
          </Link>
          <div className="dan-lan-nho h-3 shrink-0" aria-hidden="true" />
          <nav
            aria-label="Quản trị"
            className="grid flex-1 content-start gap-1 overflow-y-auto px-3 py-4"
          >
            {daily.map((item) => {
              const Icon = dailyIcons[item.href];
              return (
                <SideLink key={item.href} item={item} pathname={pathname}>
                  <Icon width={24} height={24} />
                </SideLink>
              );
            })}
            <div className="my-3 border-t border-white/20" />
            <OtherLinks user={user} pathname={pathname} />
          </nav>
        </aside>

        <div className="min-w-0">
          <header className="flex min-h-14 items-center justify-between gap-3 bg-[var(--color-brand)] px-4 text-white lg:hidden">
            <Link
              href="/admin"
              className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-editorial text-[22px] font-extrabold ${focusOnDark}`}
            >
              {SHOP_NAME}
            </Link>
            <Link
              href="/"
              className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-control)] font-bold underline ${focusOnDark}`}
            >
              Xem web
            </Link>
          </header>
          {(user.role === 'ADMIN' || user.parts.includes('ORDERS')) && <OrderAlerts />}
          <main className="px-4 pb-44 pt-5 lg:px-8 lg:pb-32 lg:pt-8">
            {mayOpenPath(user, pathname) ? children : <NotYourPart />}
          </main>
        </div>

        <nav
          aria-label="Điều hướng nhanh"
          className="thanh-duoi fixed inset-x-0 bottom-0 z-30 bg-[var(--color-brand-hover)] pb-[env(safe-area-inset-bottom)] text-[#cfe3d9] lg:hidden"
        >
          <div
            className="dan-lan-nho absolute inset-x-0 -top-3 h-3"
            aria-hidden="true"
          />
          <div className="grid auto-cols-fr grid-flow-col">
            {daily.map(({ href, label }) => {
              const Icon = dailyIcons[href];
              const isCurrent = isCurrentAdminPath(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    barItem,
                    isCurrent && 'text-[var(--color-sun)]'
                  )}
                >
                  <Icon width={26} height={26} />
                  {label}
                </Link>
              );
            })}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => menu.current?.showModal()}
              className={barItem}
            >
              <MenuIcon width={26} height={26} strokeWidth={3} />
              Thêm
            </button>
          </div>
        </nav>

        <dialog
          ref={menu}
          aria-label="Mục khác"
          // Bấm ra ngoài bảng thì đóng; bấm vào nội dung thì đích là phần tử con.
          onClick={(event) => {
            if (event.target === event.currentTarget)
              event.currentTarget.close();
          }}
          className="mb-0 mt-auto w-full max-w-none bg-[var(--color-brand-hover)] text-white backdrop:bg-black/50 lg:hidden"
        >
          <div className="grid gap-1 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <div className="flex items-center justify-between pl-3.5">
              <p className="font-editorial text-2xl font-extrabold">Mục khác</p>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => menu.current?.close()}
                className={`grid h-12 w-12 place-items-center rounded-[var(--radius-control)] ${focusOnDark}`}
              >
                <CloseIcon width={26} height={26} />
              </button>
            </div>
            <OtherLinks
              user={user}
              pathname={pathname}
              onNavigate={() => menu.current?.close()}
            />
          </div>
        </dialog>
      </div>
    </AdminUserProvider>
  );
}

function SideLink({
  item: { href, label },
  pathname,
  onNavigate,
  children,
}: {
  item: AdminNavItem;
  pathname: string;
  onNavigate?: () => void;
  children?: React.ReactNode;
}) {
  const isCurrent = isCurrentAdminPath(pathname, href);
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={onNavigate}
      className={cn(
        sideItem,
        isCurrent
          ? 'bg-[var(--color-sun)] text-[var(--color-brand-hover)]'
          : 'hover:bg-white/10'
      )}
    >
      {children}
      {label}
    </Link>
  );
}

function OtherLinks({
  user,
  pathname,
  onNavigate,
}: {
  user: AuthUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState('');

  const signOut = async () => {
    try {
      await logoutUser();
      router.replace('/');
    } catch {
      setError('Chưa đăng xuất được. Kiểm tra mạng rồi bấm lại.');
    }
  };

  return (
    <>
      {adminOtherNavigation
        .filter((item) => mayOpen(user, item))
        .map((item) => (
          <SideLink
            key={item.href}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      <Link href="/" className={`${sideItem} hover:bg-white/10`}>
        Xem web của shop
      </Link>
      <button
        type="button"
        onClick={signOut}
        className={`${sideItem} hover:bg-white/10`}
      >
        Đăng xuất
      </button>
      <p role="alert" className="px-3.5 text-[15px] empty:hidden">
        {error}
      </p>
    </>
  );
}

function NotYourPart() {
  return (
    <div className="max-w-xl">
      <h1 className="font-editorial text-[32px] font-extrabold leading-[1.1] text-[var(--color-brand)]">
        Phần này chưa giao cho bạn
      </h1>
      <p className="mt-3 text-[17px]">
        Cần làm phần này thì nhờ quản trị viên mở thêm trong mục Tài khoản.
      </p>
      <Link
        href="/admin"
        className="mt-3 inline-flex min-h-11 items-center rounded-[var(--radius-control)] text-[17px] font-medium text-[var(--color-brand)] underline"
      >
        Về trang Hôm nay
      </Link>
    </div>
  );
}

function FirstPassword({ name, onDone }: { name: string; onDone: () => void }) {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <h1 className="font-editorial text-[34px] font-extrabold leading-[1.1] text-[var(--color-brand)]">
        Đặt mật khẩu của bạn
      </h1>
      <p className="mb-6 mt-3 text-[17px]">
        Chào {name}. Mật khẩu đang dùng là mật khẩu tạm, có người khác biết. Đặt
        mật khẩu riêng rồi mới vào làm được.
      </p>
      <ChangePasswordForm currentLabel="Mật khẩu tạm" onDone={onDone} />
    </main>
  );
}

function OwnerOnly({
  pathname,
  isSignedIn,
}: {
  pathname: string;
  isSignedIn: boolean;
}) {
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-editorial text-[34px] font-extrabold leading-[1.1] text-[var(--color-brand)]">
        Trang dành cho người của shop
      </h1>
      <p className="mt-3 text-[17px]">
        {isSignedIn
          ? 'Tài khoản đang dùng không phải tài khoản của shop.'
          : 'Đăng nhập bằng tài khoản của shop để đăng hàng và xem đơn.'}
      </p>
      <Link
        href={`/login?${new URLSearchParams({ next: pathname })}`}
        className="mt-6 flex min-h-[52px] items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-sun)] px-5 text-[17px] font-bold text-[var(--color-brand-hover)] hover:bg-[#ffc71f] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
      >
        {isSignedIn ? 'Đăng nhập tài khoản khác' : 'Đăng nhập'}
      </Link>
      <Link
        href="/"
        className="mt-3 flex min-h-11 items-center justify-center rounded-[var(--radius-control)] font-medium text-[var(--color-brand)] underline"
      >
        Về trang bán hàng
      </Link>
    </main>
  );
}
