'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { adminNavigation } from '@/lib/config/admin-navigation';
import { fetchCurrentUser } from '@/lib/auth/client';
import type { AuthUser } from '@/lib/auth/types';
import { cn } from '@/lib/utils/cn';

interface AdminShellProps {
  children: React.ReactNode;
}

function isCurrentPath(pathname: string, href: string) {
  if (href === '/admin') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    fetchCurrentUser()
      .then((user) => setCurrentUser(user))
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthChecked(true));
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        window.requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const sidebar = (
    <>
      <div className="border-b border-white/10 px-5 py-5">
        <Link
          href="/admin"
          className="inline-flex rounded-sm font-editorial text-2xl font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Gia Dụng Trâm Anh
        </Link>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-white/55">
          Administration
        </p>
      </div>

      <nav
        aria-label="Điều hướng quản trị"
        className="flex-1 overflow-y-auto px-3 py-4"
      >
        {adminNavigation.map((section) => (
          <div key={section.label} className="mb-5 last:mb-0">
            <p className="px-3 pb-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-white/40">
              {section.label}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const active = isCurrentPath(pathname, item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white',
                      active
                        ? 'bg-white text-[var(--color-brand-hover)]'
                        : 'text-white/78 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <span>{item.label}</span>
                    {active ? <span aria-hidden="true">•</span> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2">
        {currentUser ? (
          <div className="rounded-lg bg-white/10 p-3 text-xs text-white">
            <p className="font-semibold truncate">{currentUser.fullName}</p>
            <p className="text-white/70 text-[11px] truncate">{currentUser.email}</p>
            <span className="mt-1 inline-block rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {currentUser.role}
            </span>
          </div>
        ) : null}
        <Link
          href="/"
          className="flex min-h-11 items-center justify-center rounded-[var(--radius-control)] border border-white/15 px-4 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          ← Xem cửa hàng
        </Link>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-[var(--color-canvas)] lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden min-h-dvh flex-col bg-[var(--color-brand-hover)] lg:sticky lg:top-0 lg:flex lg:h-dvh">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Đóng menu quản trị"
            className="absolute inset-0 bg-black/35"
            onClick={() => {
              setMobileOpen(false);
              window.requestAnimationFrame(() => menuButtonRef.current?.focus());
            }}
          />
          <aside className="relative flex h-full w-[min(18rem,86vw)] flex-col bg-[var(--color-brand-hover)] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-white/95 backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                ref={menuButtonRef}
                type="button"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-border)] text-lg text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] lg:hidden"
                aria-label="Mở menu quản trị"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                ☰
              </button>

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--color-primary)]">
                  Quản trị Gia Dụng Trâm Anh
                </p>
                <p className="truncate text-xs text-[var(--color-muted)]">
                  Giao diện quản lý nội bộ
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {currentUser?.role === 'ADMIN' ? (
                <span className="rounded-[var(--radius-pill)] bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Admin: {currentUser.fullName}
                </span>
              ) : (
                <Link
                  href={`/login?next=${pathname}`}
                  className="rounded-[var(--radius-control)] bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                >
                  🔑 Đăng nhập Admin
                </Link>
              )}

              <Link
                href="/"
                className="inline-flex min-h-9 items-center rounded-[var(--radius-control)] border border-[var(--color-border)] px-3 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)]"
              >
                Storefront
              </Link>
            </div>
          </div>
        </header>

        {/* Warning banner when not logged in as ADMIN */}
        {authChecked && (!currentUser || currentUser.role !== 'ADMIN') && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="font-bold">⚠️ Chưa xác thực quyền Quản trị (Admin):</span>{' '}
              Các thao tác tạo, sửa, xóa dữ liệu trên hệ thống yêu cầu đăng nhập bằng tài khoản Admin.
            </div>
            <Link
              href={`/login?next=${pathname}`}
              className="inline-flex w-fit items-center rounded bg-amber-800 px-3 py-1 font-semibold text-white hover:bg-amber-900 transition-colors whitespace-nowrap"
            >
              Đăng nhập Admin ngay
            </Link>
          </div>
        )}

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
