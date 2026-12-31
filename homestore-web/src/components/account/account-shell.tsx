import React from 'react';
import Link from 'next/link';
import { BambooLeafMotif } from '@/components/brand/bamboo-leaf-motif';
import { Container, Section } from '@/components/ui';
import { AccountNavigation } from '@/components/account/account-navigation';
import { LogoutButton } from '@/components/account/logout-button';
import { type AuthUser, worksForShop } from '@/lib/auth/types';

interface AccountShellProps {
  children: React.ReactNode;
  user: AuthUser;
}

export function AccountShell({ children, user }: AccountShellProps) {
  const isAdmin = worksForShop(user);
  const initial = user.fullName.normalize('NFC').match(/\p{L}/u)?.[0].toLocaleUpperCase('vi-VN') ?? '?';

  return (
    <Section className="relative overflow-hidden bg-[var(--color-canvas)] py-10 lg:py-14">
      <div
        className="pointer-events-none absolute -right-32 top-20 hidden w-80 opacity-[0.05] xl:block"
        aria-hidden="true"
      >
        <BambooLeafMotif />
      </div>

      <Container>
        <div className="mb-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-brand)]">
            Tài khoản
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-semibold text-[var(--color-brand-hover)] sm:text-4xl">
            Tài khoản của bạn
          </h1>
          <p className="mt-3 leading-7 text-[var(--color-muted)]">
            Xem đơn hàng, địa chỉ nhận hàng và những món đã lưu.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="mb-3 rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-brand)]">
                  Đã đăng nhập
                </p>
                {isAdmin ? (
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-300">
                    {user.role === 'ADMIN' ? 'CHỦ SHOP' : 'NHÂN VIÊN'}
                  </span>
                ) : (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    KHÁCH
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--color-brand-hover)] font-bold text-white">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="break-words font-semibold text-[var(--color-primary)]">{user.fullName}</p>
                  <p className="mt-1 break-all text-xs leading-5 text-[var(--color-muted)]">{user.email}</p>
                </div>
              </div>

              {isAdmin && (
                <Link
                  href="/admin"
                  className="mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-3 text-xs font-bold text-white shadow-sm hover:bg-[var(--color-brand)] transition-colors"
                >
                  🛠️ Bảng Quản Trị (Admin)
                </Link>
              )}
            </div>

            <AccountNavigation />

            <div className="mt-3">
              <LogoutButton />
            </div>
          </aside>

          <div className="min-w-0">
            {isAdmin && (
              <div className="mb-6 rounded-[var(--radius-surface-large)] border-2 border-emerald-500 bg-emerald-50/80 p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block rounded bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase tracking-wider">
                        Quản trị
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-emerald-950">
                      {user.role === 'ADMIN'
                        ? 'Tài khoản của bạn làm được mọi việc của shop'
                        : 'Tài khoản của bạn làm được một số việc của shop'}
                    </h2>
                    <p className="mt-1 text-xs text-emerald-800">
                      Mở trang quản trị để bắt đầu.
                    </p>
                  </div>
                  <Link
                    href="/admin"
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-700 px-5 text-xs font-bold text-white shadow hover:bg-emerald-800 transition-colors whitespace-nowrap"
                  >
                    Vào Bảng Quản Trị →
                  </Link>
                </div>
              </div>
            )}
            {children}
          </div>
        </div>
      </Container>
    </Section>
  );
}
