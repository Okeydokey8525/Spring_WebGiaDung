'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AdminBanner, BannerPosition } from '@/features/admin/banners/model/banner';

const STORAGE_KEY = 'homestore_admin_banners';

export function BannerCreatePreview() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('/products');
  const [position, setPosition] = useState<BannerPosition>('HERO_SLIDER');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [active, setActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập tiêu đề banner.' });
      return;
    }

    if (!imageUrl.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập URL hình ảnh cho banner.' });
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedback(null);

      const existingData = localStorage.getItem(STORAGE_KEY);
      const banners: AdminBanner[] = existingData ? JSON.parse(existingData) : [];

      const newBanner: AdminBanner = {
        id: `banner-${Date.now()}`,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        imageUrl: imageUrl.trim(),
        targetUrl: targetUrl.trim() || '/products',
        position,
        sortOrder: Number(sortOrder) || 1,
        active,
      };

      const updated = [newBanner, ...banners];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      setFeedback({ type: 'success', message: 'Tạo banner mới thành công!' });

      setTimeout(() => {
        router.push('/admin/banners');
      }, 1000);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi lưu banner.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-brand)]">
            Nội dung
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[var(--color-brand-hover)]">
            {title || 'Tạo banner mới'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">
            Quản trị banner quảng cáo, khuyến mãi và vị trí hiển thị trên Storefront.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/banners"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)] transition-colors"
          >
            ← Danh sách
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--color-brand-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)] disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? 'Đang lưu...' : '✓ Tạo banner'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-4 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Tiêu đề hiển thị <span className="text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Ưu Đãi Đồ Gia Dụng Cao Cấp - Giảm Đến 30%"
                  className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </label>
            </div>

            <div>
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Vị trí hiển thị <span className="text-rose-500">*</span>
                </span>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as BannerPosition)}
                  className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                >
                  <option value="HERO_SLIDER">Hero Slider (Trang chủ)</option>
                  <option value="TOP_PROMO">Thanh thông báo Top</option>
                  <option value="SIDEBAR">Cột bên (Sidebar)</option>
                  <option value="FOOTER_PROMO">Chân trang (Footer Promo)</option>
                </select>
              </label>
            </div>

            <div>
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Thứ tự ưu tiên
                </span>
                <input
                  type="number"
                  min="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  placeholder="1"
                  className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Phụ đề / Mô tả ngắn
                </span>
                <textarea
                  rows={3}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Nồi chiên, máy xay, bếp từ chính hãng bảo hành 24 tháng..."
                  className="mt-2 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  URL Hình ảnh banner <span className="text-rose-500">*</span>
                </span>
                <input
                  type="url"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </label>
            </div>

            <div>
              <label className="block">
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Link đích khi bấm banner
                </span>
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="/products hoặc /products?category=kitchen"
                  className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </label>
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Kích hoạt hiển thị ngay
                </span>
              </label>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)]">
            <p className="text-sm font-bold text-[var(--color-primary)]">
              Xem trước Banner (Live Preview)
            </p>
            <div className="mt-4 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-surface-subtle)]">
              {imageUrl.trim() ? (
                <div className="relative aspect-[16/9] w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Preview banner"
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://placehold.co/600x350?text=Ảnh+không+hợp+lệ';
                    }}
                  />
                  <div className="absolute inset-0 bg-black/40 flex flex-col justify-end p-4 text-white">
                    <p className="text-sm font-bold">{title || 'Tiêu đề banner'}</p>
                    <p className="text-xs text-white/80 line-clamp-1">{subtitle || 'Mô tả tóm tắt banner...'}</p>
                  </div>
                </div>
              ) : (
                <div className="flex aspect-[16/9] items-center justify-center p-4 text-center text-xs text-[var(--color-muted)]">
                  Nhập URL hình ảnh để xem trước trực tiếp tại đây.
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
