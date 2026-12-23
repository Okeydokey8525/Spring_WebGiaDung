'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  productEditorTabs,
  type ProductEditorTab,
} from '@/features/admin/products/product-editor-tabs';
import {
  fetchAdminProductById,
  fetchAdminProductVariants,
  fetchAdminProductMedia,
  updateAdminProduct,
  updateAdminVariant,
  createAdminMedia,
  type AdminProduct,
  type AdminVariant,
  type AdminMedia,
} from '../data/admin-product-api';
import {
  adjustAdminStock,
  fetchAdminVariantStock,
} from '@/features/admin/inventory/data/admin-inventory-api';
import { formatVND } from '@/lib/format-currency';

interface AdminProductEditorContainerProps {
  id: string;
  activeTab: ProductEditorTab;
}

export function AdminProductEditorContainer({
  id,
  activeTab,
}: AdminProductEditorContainerProps) {
  const numId = parseInt(id, 10);
  const isNumericId = !isNaN(numId);

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [variants, setVariants] = useState<AdminVariant[]>([]);
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states for Info Tab
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [desc, setDesc] = useState('');
  const [active, setActive] = useState(true);

  // Form state for Media Tab
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaAlt, setNewMediaAlt] = useState('');
  const [isPrimaryMedia, setIsPrimaryMedia] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!isNumericId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [prod, vars, meds] = await Promise.all([
        fetchAdminProductById(numId),
        fetchAdminProductVariants(numId),
        fetchAdminProductMedia(numId),
      ]);

      if (prod) {
        setProduct(prod);
        setName(prod.name);
        setSlug(prod.slug);
        setShortDesc(prod.shortDescription || '');
        setDesc(prod.description || '');
        setActive(prod.status === 'ACTIVE');
      }
      setVariants(vars);
      setMedia(meds);
    } finally {
      setIsLoading(false);
    }
  }, [numId, isNumericId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      const updated = await updateAdminProduct(product.id, {
        categoryId: product.categoryId,
        brandId: product.brandId,
        name: name.trim(),
        slug: slug.trim(),
        shortDescription: shortDesc.trim() || undefined,
        description: desc.trim() || undefined,
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        // Unticking hides a product on sale; a draft or archived product keeps its own status.
        status: active ? 'ACTIVE' : product.status === 'ACTIVE' ? 'INACTIVE' : product.status,
      });
      setProduct(updated);
      setFeedback({ type: 'success', message: 'Lưu thông tin sản phẩm thành công!' });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Không thể lưu sản phẩm.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !newMediaUrl.trim()) return;

    try {
      setIsSaving(true);
      setFeedback(null);
      const created = await createAdminMedia(product.id, {
        url: newMediaUrl.trim(),
        altText: newMediaAlt.trim() || undefined,
        mediaType: 'IMAGE',
        isPrimary: isPrimaryMedia,
        sortOrder: media.length + 1,
      });
      setMedia([...media, created]);
      setNewMediaUrl('');
      setNewMediaAlt('');
      setIsPrimaryMedia(false);
      setFeedback({ type: 'success', message: 'Thêm hình ảnh thành công!' });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Không thể thêm ảnh.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateVariantPrice = async (v: AdminVariant, newPrice: number) => {
    try {
      setIsSaving(true);
      setFeedback(null);
      const updated = await updateAdminVariant(v, { price: newPrice });
      setVariants(variants.map((item) => (item.id === v.id ? updated : item)));
      setFeedback({ type: 'success', message: `Đã cập nhật giá biến thể ${v.sku}!` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật giá.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateStock = async (v: AdminVariant) => {
    try {
      setIsSaving(true);
      setFeedback(null);
      const current = (await fetchAdminVariantStock(v.id)).quantityOnHand;
      const answer = prompt(`Số lượng tồn kho mới của ${v.sku}:`, String(current));
      if (answer === null) return;

      const wanted = Number(answer);
      if (answer.trim() === '' || !Number.isInteger(wanted) || wanted < 0) {
        throw new Error('Tồn kho phải là số nguyên từ 0 trở lên.');
      }
      // Send the difference, so an order placed while the dialog was open is not overwritten.
      const quantity =
        wanted === current ? current : (await adjustAdminStock(v.id, wanted - current)).quantityOnHand;
      setFeedback({ type: 'success', message: `Tồn kho ${v.sku} hiện là ${quantity}.` });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi cập nhật tồn kho.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-slate-900 border-r-transparent" />
          <p className="mt-3 text-xs text-slate-500">Đang tải thông tin sản phẩm...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/products"
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            ← Quay lại danh mục sản phẩm
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Chỉnh sửa: <span className="text-blue-600">{product?.name || id}</span>
          </h1>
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

      {/* Tabs Header */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {productEditorTabs.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Link
              key={tab.key}
              href={`/admin/products/${id}?tab=${tab.key}`}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Tab Contents */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveInfo} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs">
          <h2 className="text-sm font-bold text-slate-800">Thông tin cơ bản</h2>

          <div>
            <label className="block font-bold text-slate-700">Tên sản phẩm *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700">Slug *</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700">Mô tả ngắn</label>
            <textarea
              rows={2}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700">Mô tả chi tiết</label>
            <textarea
              rows={4}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <label className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 rounded text-slate-900 focus:ring-slate-900"
            />
            <span className="font-semibold text-slate-800">Hiển thị sản phẩm đang bán</span>
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {isSaving ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </form>
      )}

      {activeTab === 'variants' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Danh sách Biến thể ({variants.length})</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tên biến thể</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Giá bán</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {variants.map((v) => (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{v.title}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{v.sku}</td>
                    <td className="px-4 py-3 font-bold text-blue-600">{formatVND(v.price)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          v.status === 'ACTIVE'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {v.status === 'ACTIVE' ? 'Đang bán' : 'Không bán'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Quản lý Bảng giá theo Biến thể</h2>

          <div className="divide-y divide-slate-100">
            {variants.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold text-xs text-slate-800">{v.title}</div>
                  <div className="font-mono text-[11px] text-slate-500">SKU: {v.sku}</div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">Giá hiện tại: <strong>{formatVND(v.price)}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      const str = prompt('Nhập giá mới (VND):', String(v.price));
                      if (str && !isNaN(Number(str))) {
                        handleUpdateVariantPrice(v, Number(str));
                      }
                    }}
                    className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-900 hover:text-white"
                  >
                    Đổi giá
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-800">Quản lý Tồn kho Biến thể</h2>

          <div className="divide-y divide-slate-100">
            {variants.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <div className="font-semibold text-xs text-slate-800">{v.title}</div>
                  <div className="font-mono text-[11px] text-slate-500">SKU: {v.sku}</div>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleUpdateStock(v)}
                  className="rounded bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-900 hover:text-white"
                >
                  Điều chỉnh số lượng tồn kho
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'media' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-sm font-bold text-slate-800">Bộ sưu tập Hình ảnh ({media.length})</h2>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {media.map((m) => (
              <div key={m.id} className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.altText || ''} className="h-full w-full object-cover" />
                {m.isPrimary && (
                  <span className="absolute left-2 top-2 rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                    Ảnh chính
                  </span>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddMedia} className="border-t border-slate-100 pt-4 space-y-3 text-xs">
            <h3 className="font-bold text-slate-800">Thêm hình ảnh mới</h3>
            <div>
              <label className="block text-slate-600">URL hình ảnh *</label>
              <input
                type="url"
                required
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-600">Alt text</label>
              <input
                type="text"
                value={newMediaAlt}
                onChange={(e) => setNewMediaAlt(e.target.value)}
                placeholder="Mô tả hình ảnh..."
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-900"
              />
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPrimaryMedia}
                onChange={(e) => setIsPrimaryMedia(e.target.checked)}
                className="h-4 w-4 rounded text-slate-900"
              />
              <span className="text-slate-700">Đặt làm ảnh chính</span>
            </label>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              + Thêm ảnh
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
