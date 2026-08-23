'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { AdminBanner, BannerPosition } from '../model/banner';

const STORAGE_KEY = 'homestore_admin_banners';

const initialDefaultBanners: AdminBanner[] = [
  {
    id: 'banner-1',
    title: 'Đồ Gia Dụng Thông Minh - Nâng Tầm Không Gian Sống',
    subtitle: 'Khám phá bộ sưu tập đồ dùng gia đình cao cấp, tiện nghi và hiện đại.',
    imageUrl: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80',
    targetUrl: '/products',
    position: 'HERO_SLIDER',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'banner-2',
    title: 'Ưu Đãi Thiết Bị Nhà Bếp - Giảm Đến 30%',
    subtitle: 'Nồi chiên, máy xay, bếp từ chính hãng bảo hành 24 tháng.',
    imageUrl: 'https://images.unsplash.com/photo-1588854337236-6889d631faa8?auto=format&fit=crop&w=1200&q=80',
    targetUrl: '/products?category=kitchen',
    position: 'HERO_SLIDER',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'banner-3',
    title: 'Miễn Phí Giao Hàng Toàn Quốc Cho Đơn Hàng Từ 500k',
    subtitle: 'Giao hàng hỏa tốc trong 2 giờ tại nội thành Hà Nội & TP.HCM.',
    imageUrl: 'https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=1200&q=80',
    targetUrl: '/products',
    position: 'TOP_PROMO',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'banner-4',
    title: 'Bộ Sưu Tập Thiết Bị Điện Gia Dụng',
    subtitle: 'Tiện nghi cho mọi góc nhỏ trong ngôi nhà của bạn.',
    imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1200&q=80',
    targetUrl: '/products?category=home-appliances',
    position: 'SIDEBAR',
    sortOrder: 1,
    active: true,
  },
];

function getPositionLabel(pos: BannerPosition) {
  switch (pos) {
    case 'HERO_SLIDER':
      return 'Hero Slider';
    case 'TOP_PROMO':
      return 'Thanh thông báo Top';
    case 'SIDEBAR':
      return 'Cột bên (Sidebar)';
    case 'FOOTER_PROMO':
      return 'Chân trang (Footer)';
  }
}

export function AdminBannersTable() {
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [selectedPosition, setSelectedPosition] = useState<BannerPosition | 'ALL'>('ALL');
  const [isLoaded, setIsLoaded] = useState(false);

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<AdminBanner | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [position, setPosition] = useState<BannerPosition>('HERO_SLIDER');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [active, setActive] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setBanners(JSON.parse(stored));
      } else {
        setBanners(initialDefaultBanners);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDefaultBanners));
      }
    } catch {
      setBanners(initialDefaultBanners);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveBanners = useCallback((newBanners: AdminBanner[]) => {
    setBanners(newBanners);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newBanners));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openCreateModal = () => {
    setEditingBanner(null);
    setTitle('');
    setSubtitle('');
    setImageUrl('');
    setTargetUrl('/products');
    setPosition('HERO_SLIDER');
    setSortOrder(banners.length + 1);
    setActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (b: AdminBanner) => {
    setEditingBanner(b);
    setTitle(b.title);
    setSubtitle(b.subtitle || '');
    setImageUrl(b.imageUrl);
    setTargetUrl(b.targetUrl);
    setPosition(b.position);
    setSortOrder(b.sortOrder);
    setActive(b.active);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingBanner) {
      const updated = banners.map((b) =>
        b.id === editingBanner.id
          ? {
              ...b,
              title: title.trim(),
              subtitle: subtitle.trim() || undefined,
              imageUrl: imageUrl.trim(),
              targetUrl: targetUrl.trim(),
              position,
              sortOrder,
              active,
            }
          : b
      );
      saveBanners(updated);
    } else {
      const newBanner: AdminBanner = {
        id: `banner-${Date.now()}`,
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        imageUrl: imageUrl.trim(),
        targetUrl: targetUrl.trim(),
        position,
        sortOrder,
        active,
      };
      saveBanners([...banners, newBanner]);
    }

    setIsModalOpen(false);
  };

  const handleToggleActive = (id: string) => {
    const updated = banners.map((b) =>
      b.id === id ? { ...b, active: !b.active } : b
    );
    saveBanners(updated);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa banner này?')) return;
    const updated = banners.filter((b) => b.id !== id);
    saveBanners(updated);
  };

  const filtered = banners.filter(
    (b) => selectedPosition === 'ALL' || b.position === selectedPosition
  );

  if (!isLoaded) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <div className="text-xs text-slate-500">Đang tải banner...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Position Filter & Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(['ALL', 'HERO_SLIDER', 'TOP_PROMO', 'SIDEBAR', 'FOOTER_PROMO'] as const).map((pos) => {
            const isActive = pos === selectedPosition;
            return (
              <button
                key={pos}
                type="button"
                onClick={() => setSelectedPosition(pos)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {pos === 'ALL' ? 'Tất cả vị trí' : getPositionLabel(pos)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
        >
          + Thêm banner mới
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Ảnh</th>
                <th className="px-4 py-3.5">Tiêu đề & Link</th>
                <th className="px-4 py-3.5">Vị trí</th>
                <th className="px-4 py-3.5 text-center">Thứ tự</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Không có banner nào ở vị trí này.
                  </td>
                </tr>
              ) : (
                filtered.map((banner) => (
                  <tr key={banner.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="relative aspect-video h-12 overflow-hidden rounded border border-slate-200 bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={banner.imageUrl}
                          alt={banner.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800">{banner.title}</div>
                      {banner.subtitle && (
                        <div className="max-w-md truncate text-[11px] text-slate-500">
                          {banner.subtitle}
                        </div>
                      )}
                      <div className="font-mono text-[10px] text-blue-600 truncate max-w-xs">
                        {banner.targetUrl}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {getPositionLabel(banner.position)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-800">
                      {banner.sortOrder}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(banner.id)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          banner.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {banner.active ? 'Đang bật' : 'Tắt'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(banner)}
                        className="inline-flex items-center rounded bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-900 hover:text-white"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(banner.id)}
                        className="inline-flex items-center rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingBanner ? 'Chỉnh sửa Banner' : 'Thêm Banner mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3.5">
              <div>
                <label className="block font-bold text-slate-700">Tiêu đề Banner *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Đồ gia dụng thông minh..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Phụ đề / Slogan ngắn</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ví dụ: Giảm giá đến 30%..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">URL hình ảnh *</label>
                <input
                  type="url"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700">Link điều hướng (Target URL) *</label>
                <input
                  type="text"
                  required
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="/products hoặc /products?category=kitchen"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-mono outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700">Vị trí hiển thị *</label>
                  <select
                    value={position}
                    onChange={(e) => setPosition(e.target.value as BannerPosition)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                  >
                    <option value="HERO_SLIDER">Hero Slider</option>
                    <option value="TOP_PROMO">Thanh thông báo Top</option>
                    <option value="SIDEBAR">Cột bên (Sidebar)</option>
                    <option value="FOOTER_PROMO">Chân trang (Footer)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700">Thứ tự sắp xếp *</label>
                  <input
                    type="number"
                    min={1}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">Bật hiển thị banner trên web</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
                >
                  {editingBanner ? 'Cập nhật' : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
