'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createAdminProduct,
  createAdminVariant,
  createAdminMedia,
} from '../data/admin-product-api';
import { updateAdminInventory } from '@/features/admin/inventory/data/admin-inventory-api';
import {
  fetchAdminCategories,
  fetchAdminBrands,
  type CategoryResponse,
  type BrandResponse,
} from '@/features/admin/taxonomy/data/admin-taxonomy-api';

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function AdminCreateProductForm() {
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [isLoadingTaxonomy, setIsLoadingTaxonomy] = useState(true);

  // Form states
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [brandId, setBrandId] = useState<number | ''>('');
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT'>('ACTIVE');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');

  // Initial Variant states
  const [sku, setSku] = useState('');
  const [isSkuManual, setIsSkuManual] = useState(false);
  const [variantTitle, setVariantTitle] = useState('Mặc định');
  const [price, setPrice] = useState<string>('150000');
  const [compareAtPrice, setCompareAtPrice] = useState<string>('200000');
  const [costPrice, setCostPrice] = useState<string>('100000');
  const [quantityOnHand, setQuantityOnHand] = useState<string>('50');

  // Media state
  const [imageUrl, setImageUrl] = useState('');

  // UI status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    async function loadTaxonomy() {
      try {
        setIsLoadingTaxonomy(true);
        const [catList, brandList] = await Promise.all([
          fetchAdminCategories(),
          fetchAdminBrands(),
        ]);
        setCategories(catList);
        setBrands(brandList);

        if (catList.length > 0) {
          setCategoryId(catList[0].id);
        }
      } catch {
        // Ignore taxonomy load errors
      } finally {
        setIsLoadingTaxonomy(false);
      }
    }
    loadTaxonomy();
  }, []);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isSlugManual) {
      const generatedSlug = slugify(val);
      setSlug(generatedSlug);
      if (!isSkuManual && generatedSlug) {
        setSku(`HS-${generatedSlug.toUpperCase().slice(0, 15)}`);
      }
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsSlugManual(true);
    setSlug(e.target.value);
  };

  const handleSkuChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsSkuManual(true);
    setSku(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập tên sản phẩm.' });
      return;
    }

    if (!categoryId) {
      setFeedback({ type: 'error', message: 'Vui lòng chọn danh mục cho sản phẩm.' });
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedback(null);

      // 1. Tạo Product
      const finalSlug = slug.trim() || slugify(name);
      const productPayload = {
        categoryId: Number(categoryId),
        brandId: brandId ? Number(brandId) : null,
        name: name.trim(),
        slug: finalSlug,
        shortDescription: shortDescription.trim() || undefined,
        description: description.trim() || undefined,
        status,
        seoTitle: name.trim(),
        seoDescription: shortDescription.trim() || undefined,
      };

      const newProduct = await createAdminProduct(productPayload);
      const problems: string[] = [];

      // 2. Tạo Variant mặc định (nếu có giá/sku)
      const numPrice = parseFloat(price) || 0;
      const finalSku = sku.trim() || `HS-${newProduct.id}-${Date.now().toString().slice(-4)}`;

      try {
        const newVariant = await createAdminVariant(newProduct.id, {
          sku: finalSku,
          title: variantTitle.trim() || 'Mặc định',
          price: numPrice,
          compareAtPrice: compareAtPrice ? parseFloat(compareAtPrice) : undefined,
          costPrice: costPrice ? parseFloat(costPrice) : undefined,
          status: 'ACTIVE',
          sortOrder: 1,
        });

        // 3. Cập nhật tồn kho nếu có
        const stockQty = parseInt(quantityOnHand, 10);
        if (!isNaN(stockQty) && stockQty >= 0) {
          await updateAdminInventory(newVariant.id, {
            quantityOnHand: stockQty,
            lowStockThreshold: 5,
            allowBackorder: false,
          }).catch(() => problems.push('tồn kho'));
        }
      } catch {
        problems.push('giá bán và tồn kho');
      }

      // 4. Thêm ảnh nếu có URL
      if (imageUrl.trim()) {
        try {
          await createAdminMedia(newProduct.id, {
            url: imageUrl.trim(),
            altText: name.trim(),
            mediaType: 'IMAGE',
            isPrimary: true,
            sortOrder: 1,
          });
        } catch {
          problems.push('ảnh');
        }
      }

      if (problems.length > 0) {
        setFeedback({
          type: 'error',
          message: `Đã tạo sản phẩm "${newProduct.name}" nhưng chưa lưu được: ${problems.join(', ')}. Hãy mở sản phẩm trong danh sách để bổ sung, đừng tạo lại.`,
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: `Tạo sản phẩm "${newProduct.name}" thành công! Đang chuyển hướng...`,
      });

      setTimeout(() => {
        router.push(`/admin/products/${newProduct.id}`);
      }, 1200);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi tạo sản phẩm.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/products"
            className="text-xs font-semibold text-[var(--color-muted)] hover:text-[var(--color-primary)] transition-colors"
          >
            ← Quay lại danh sách sản phẩm
          </Link>
          <h1 className="mt-1 font-editorial text-2xl font-bold tracking-tight text-[var(--color-primary)]">
            Thêm sản phẩm mới
          </h1>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Nhập thông tin sản phẩm từ bàn phím và lưu trực tiếp vào cơ sở dữ liệu hệ thống.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)] transition-colors"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--color-brand-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)] focus:ring-offset-2 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Đang lưu...
              </span>
            ) : (
              '✓ Lưu sản phẩm'
            )}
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

      {/* Grid: Main Info + Side Info */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cột trái: Thông tin chi tiết */}
        <div className="space-y-6 lg:col-span-2">
          {/* Card 1: Thông tin cơ bản */}
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--color-primary)]">
              1. Thông tin chung
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                Tên sản phẩm <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={handleNameChange}
                placeholder="VD: Nồi chiên không dầu Lock&Lock 5.2L"
                className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Đường dẫn (Slug)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={handleSlugChange}
                  placeholder="noi-chien-khong-dau-lock-lock-5-2l"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Trạng thái
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'DRAFT')}
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                >
                  <option value="ACTIVE">Hiển thị (Active)</option>
                  <option value="DRAFT">Bản nháp (Draft)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                Mô tả ngắn
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Mô tả tóm tắt tính năng nổi bật của sản phẩm..."
                className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                Mô tả chi tiết
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Chi tiết về thông số kỹ thuật, chất liệu, cách bảo quản và hướng dẫn sử dụng..."
                className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </div>
          </div>

          {/* Card 2: Biến thể & Giá khởi tạo */}
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--color-primary)]">
              2. Phiên bản & Giá bán khởi tạo
            </h2>
            <p className="text-xs text-[var(--color-muted)]">
              Thiết lập phiên bản mặc định đầu tiên cho sản phẩm (bạn có thể thêm nhiều biến thể hơn sau khi tạo).
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Mã SKU <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={handleSkuChange}
                  placeholder="VD: HS-NCKD-01"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm font-mono text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Tên phiên bản
                </label>
                <input
                  type="text"
                  value={variantTitle}
                  onChange={(e) => setVariantTitle(e.target.value)}
                  placeholder="VD: Mặc định / Màu Đen 5L"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Giá bán (VNĐ) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="150000"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Giá gốc niêm yết (VNĐ)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  placeholder="200000"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-muted)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                  Số lượng tồn kho
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={quantityOnHand}
                  onChange={(e) => setQuantityOnHand(e.target.value)}
                  placeholder="50"
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Cột phải: Phân loại & Hình ảnh */}
        <div className="space-y-6">
          {/* Phân loại danh mục & thương hiệu */}
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] space-y-4">
            <h2 className="text-base font-bold text-[var(--color-primary)]">
              Phân loại
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                Danh mục <span className="text-rose-500">*</span>
              </label>
              {isLoadingTaxonomy ? (
                <div className="text-xs text-[var(--color-muted)]">Đang tải danh mục...</div>
              ) : (
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                >
                  {categories.length === 0 ? (
                    <option value="">Không có danh mục nào</option>
                  ) : (
                    categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                Thương hiệu
              </label>
              {isLoadingTaxonomy ? (
                <div className="text-xs text-[var(--color-muted)]">Đang tải thương hiệu...</div>
              ) : (
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                >
                  <option value="">-- Không chọn thương hiệu --</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Hình ảnh đại diện */}
          <div className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] space-y-4">
            <h2 className="text-base font-bold text-[var(--color-primary)]">
              Hình ảnh đại diện
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-primary)] mb-1">
                URL hình ảnh
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
              <p className="mt-1 text-[11px] text-[var(--color-muted)]">
                Dán đường dẫn ảnh trực tiếp (JPG, PNG, WEBP).
              </p>
            </div>

            {imageUrl.trim() ? (
              <div className="overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-2">
                <p className="mb-1 text-[11px] font-semibold text-[var(--color-muted)]">Xem trước:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Xem trước ảnh"
                  className="h-44 w-full rounded object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://placehold.co/400x300?text=Ảnh+không+hợp+lệ';
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </form>
  );
}
