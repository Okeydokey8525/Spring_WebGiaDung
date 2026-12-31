'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createAdminBrand } from '@/features/admin/taxonomy/data/admin-taxonomy-api';
import {
  createAdminAttribute,
  createAdminAttributeValue,
} from '@/features/admin/attributes/data/admin-attribute-api';

type EntityKind = 'brand' | 'attribute';

interface EntityCreatePreviewProps {
  kind: EntityKind;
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

export function EntityCreatePreview({ kind }: EntityCreatePreviewProps) {
  const router = useRouter();
  const isAttribute = kind === 'attribute';

  // Form states
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [active, setActive] = useState(true);

  // Attribute values state (if kind === 'attribute')
  const [valuesList, setValuesList] = useState<
    { value: string; slug: string }[]
  >([]);
  const [newValueText, setNewValueText] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isSlugManual) {
      setSlug(slugify(val));
    }
  };

  const handleAddValue = () => {
    if (!newValueText.trim()) return;
    const valSlug = slugify(newValueText);
    setValuesList([
      ...valuesList,
      { value: newValueText.trim(), slug: valSlug },
    ]);
    setNewValueText('');
  };

  const handleRemoveValue = (index: number) => {
    setValuesList(valuesList.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setFeedback({
        type: 'error',
        message: `Vui lòng nhập tên ${isAttribute ? 'thuộc tính' : 'thương hiệu'}.`,
      });
      return;
    }

    try {
      setIsSubmitting(true);
      setFeedback(null);
      const finalSlug = slug.trim() || slugify(name);

      if (isAttribute) {
        // 1. Tạo attribute
        const createdAttr = await createAdminAttribute({
          name: name.trim(),
          slug: finalSlug,
          description: description.trim() || undefined,
        });

        // 2. Tạo các giá trị con nếu có
        for (const valItem of valuesList) {
          await createAdminAttributeValue(createdAttr.id, {
            value: valItem.value,
            slug: valItem.slug,
          }).catch(() => null);
        }

        setFeedback({
          type: 'success',
          message: `Tạo thuộc tính "${createdAttr.name}" thành công!`,
        });

        setTimeout(() => {
          router.push('/admin/attributes');
        }, 1000);
      } else {
        // Tạo brand
        const createdBrand = await createAdminBrand({
          name: name.trim(),
          slug: finalSlug,
          description: description.trim() || undefined,
          logoUrl: logoUrl.trim() || undefined,
          websiteUrl: websiteUrl.trim() || undefined,
          active,
        });

        setFeedback({
          type: 'success',
          message: `Tạo thương hiệu "${createdBrand.name}" thành công!`,
        });

        setTimeout(() => {
          router.push('/admin/brands');
        }, 1000);
      }
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : `Đã có lỗi khi tạo ${isAttribute ? 'thuộc tính' : 'thương hiệu'}.`,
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
            {isAttribute ? 'Thuộc tính' : 'Thương hiệu'}
          </p>
          <h1 className="mt-2 font-editorial text-3xl font-semibold text-[var(--color-brand-hover)]">
            {name ||
              (isAttribute ? 'Tạo thuộc tính mới' : 'Tạo thương hiệu mới')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">
            {isAttribute
              ? 'Tạo thuộc tính phân loại (Màu sắc, Dung tích, Kích thước...) và định nghĩa các giá trị tương ứng.'
              : 'Tạo nhà sản xuất, thương hiệu phân phối đồ gia dụng trên hệ thống Gia Dụng Trâm Ank.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={isAttribute ? '/admin/attributes' : '/admin/brands'}
            className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-brand-soft)] transition-colors"
          >
            ← Danh sách
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-10 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--color-brand-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)] disabled:opacity-50 transition-colors"
          >
            {isSubmitting
              ? 'Đang lưu...'
              : isAttribute
                ? '✓ Tạo thuộc tính'
                : '✓ Tạo thương hiệu'}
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
          <div>
            <label className="block">
              <span className="text-sm font-semibold text-[var(--color-primary)]">
                Tên {isAttribute ? 'thuộc tính' : 'thương hiệu'}{' '}
                <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={handleNameChange}
                placeholder={
                  isAttribute
                    ? 'Ví dụ: Dung tích, Màu sắc'
                    : 'Ví dụ: Lock&Lock, Philips'
                }
                className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </label>
          </div>

          <div>
            <label className="block">
              <span className="text-sm font-semibold text-[var(--color-primary)]">
                Mã / Slug
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setIsSlugManual(true);
                  setSlug(e.target.value);
                }}
                placeholder={
                  isAttribute ? 'capacity, color' : 'lock-lock, philips'
                }
                className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </label>
          </div>

          {!isAttribute && (
            <>
              <div>
                <label className="block">
                  <span className="text-sm font-semibold text-[var(--color-primary)]">
                    URL Logo thương hiệu
                  </span>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                  />
                </label>
              </div>

              <div>
                <label className="block">
                  <span className="text-sm font-semibold text-[var(--color-primary)]">
                    Website phân phối
                  </span>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://brand-domain.com"
                    className="mt-2 min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
                  />
                </label>
              </div>
            </>
          )}

          <div className="md:col-span-2">
            <label className="block">
              <span className="text-sm font-semibold text-[var(--color-primary)]">
                Mô tả
              </span>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={`Mô tả chi tiết về ${isAttribute ? 'thuộc tính' : 'thương hiệu'}...`}
                className="mt-2 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)] transition-colors"
              />
            </label>
          </div>

          {!isAttribute && (
            <div className="md:col-span-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span className="text-sm font-semibold text-[var(--color-primary)]">
                  Kích hoạt thương hiệu trên hệ thống
                </span>
              </label>
            </div>
          )}
        </div>

        {isAttribute && (
          <div className="mt-6 rounded-[var(--radius-surface)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-5">
            <h2 className="font-semibold text-[var(--color-primary)] text-sm">
              Giá trị thuộc tính ban đầu
            </h2>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Ví dụ nếu thuộc tính là &quot;Màu sắc&quot;, thêm: Đen, Trắng,
              Bạc... Nếu là &quot;Dung tích&quot;, thêm: 1.5L, 3.5L, 5L...
            </p>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={newValueText}
                onChange={(e) => setNewValueText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddValue();
                  }
                }}
                placeholder="Nhập giá trị (VD: Đen Nhám)"
                className="min-h-10 flex-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)]"
              />
              <button
                type="button"
                onClick={handleAddValue}
                className="inline-flex min-h-10 items-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-brand-hover)]"
              >
                + Thêm giá trị
              </button>
            </div>

            {valuesList.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {valuesList.map((val, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-brand-hover)]"
                  >
                    {val.value}
                    <button
                      type="button"
                      onClick={() => handleRemoveValue(idx)}
                      className="ml-1 text-rose-500 hover:text-rose-700 font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </form>
  );
}
