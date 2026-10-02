'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { StoreCategory } from '@/lib/config/store-categories';
import {
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  type CategoryResponse,
} from '@/features/admin/taxonomy/data/admin-taxonomy-api';

interface CategoryEditorProps {
  mode: 'create' | 'edit';
  category?: StoreCategory;
  order?: number;
}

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

export function CategoryEditor({
  mode,
  category,
}: CategoryEditorProps) {
  const router = useRouter();

  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [matchingApiCat, setMatchingApiCat] = useState<CategoryResponse | null>(null);

  const [name, setName] = useState(category?.label || '');
  const [slug, setSlug] = useState(category?.key || '');
  const [isSlugManual, setIsSlugManual] = useState(!!category?.key);
  const [description, setDescription] = useState(category?.description || '');
  const [parentId, setParentId] = useState<string>('');
  const [active, setActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    async function loadAllCategories() {
      try {
        const list = await fetchAdminCategories();
        setCategories(list);

        if (mode === 'edit' && category?.key) {
          const matched = list.find((c) => c.slug === category.key);
          if (matched) {
            setMatchingApiCat(matched);
            setName(matched.name);
            setSlug(matched.slug);
            setDescription(matched.description || '');
            setParentId(matched.parentId ? String(matched.parentId) : '');
            setActive(matched.active);
          }
        }
      } catch {
        // Ignore load error
      }
    }
    loadAllCategories();
  }, [mode, category?.key]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isSlugManual) {
      setSlug(slugify(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Vui lòng nhập tên danh mục.' });
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedback(null);

      const finalSlug = slug.trim() || slugify(name);
      const parentIdNum = parentId ? Number(parentId) : undefined;

      if (mode === 'edit' && matchingApiCat) {
        await updateAdminCategory(matchingApiCat.id, {
          name: name.trim(),
          slug: finalSlug,
          description: description.trim() || undefined,
          parentId: parentIdNum,
          active,
        });
        setFeedback({ type: 'success', message: 'Cập nhật danh mục thành công!' });
      } else {
        await createAdminCategory({
          name: name.trim(),
          slug: finalSlug,
          description: description.trim() || undefined,
          parentId: parentIdNum,
          active,
        });
        setFeedback({ type: 'success', message: 'Tạo danh mục mới thành công!' });
      }

      setTimeout(() => {
        router.push('/admin/categories');
      }, 1000);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Lỗi khi lưu danh mục.',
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
            {mode === 'create' ? 'Danh mục mới' : 'Chỉnh sửa danh mục'}
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[var(--color-brand-hover)]">
            {name || (mode === 'create' ? 'Tạo danh mục' : 'Chỉnh sửa danh mục')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">
            Quản lý tên hiển thị, slug đường dẫn, danh mục cha và mô tả của danh mục.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/categories"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)] transition-colors"
          >
            ← Danh sách
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--color-brand-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)] disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? 'Đang lưu...' : mode === 'create' ? '✓ Tạo danh mục' : '✓ Lưu thay đổi'}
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

      <section className="rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-subtle)] sm:p-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block">
              <span className="text-sm font-semibold text-[var(--color-primary)]">
                Tên danh mục <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={handleNameChange}
                placeholder="Nhập tên danh mục (VD: Thiết Bị Nhà Bếp)"
                className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-[var(--color-primary)]">
              Khóa / Đường dẫn (Slug)
            </span>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setIsSlugManual(true);
                setSlug(e.target.value);
              }}
              placeholder="thiet-bi-nha-bep"
              className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
            />
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-[var(--color-primary)]">
              Danh mục cha (Tùy chọn)
            </span>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
            >
              <option value="">-- Là danh mục gốc --</option>
              {categories
                .filter((c) => !matchingApiCat || c.id !== matchingApiCat.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>

          <div className="md:col-span-2">
            <label className="block">
              <span className="text-sm font-semibold text-[var(--color-primary)]">
                Mô tả danh mục
              </span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả ngắn gọn về nhóm sản phẩm thuộc danh mục này..."
                className="mt-2 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </label>
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span className="text-sm font-semibold text-[var(--color-primary)]">
              Kích hoạt hiển thị trên Storefront
            </span>
          </label>
        </div>
      </section>
    </form>
  );
}
