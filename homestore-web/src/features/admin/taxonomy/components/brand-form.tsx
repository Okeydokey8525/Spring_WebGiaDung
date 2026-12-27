'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field, Switch } from '@/features/admin/goods/components/fields';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { SaveBar } from '@/features/admin/goods/components/save-bar';
import {
  focusRing,
  inputBox,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { adminRequest } from '@/features/admin/request';
import { useSaving } from '@/features/admin/use-saving';
import {
  type BrandResponse,
  createAdminBrand,
  deleteAdminBrand,
  updateAdminBrand,
} from '../data/admin-taxonomy-api';

const LIST = '/admin/brands';

export function BrandEditor({ id }: { id: number }) {
  const load = useCallback(
    () => adminRequest<BrandResponse>(`/brands/${id}`),
    [id]
  );
  return (
    <LoadGate load={load}>{(brand) => <BrandForm brand={brand} />}</LoadGate>
  );
}

export function BrandForm({ brand }: { brand?: BrandResponse }) {
  const router = useRouter();
  const { run, message, isBusy } = useSaving();
  const [name, setName] = useState(brand?.name ?? '');
  const [description, setDescription] = useState(brand?.description ?? '');
  const [active, setActive] = useState(brand?.active ?? true);
  const [isTried, setIsTried] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const error = isTried && !name.trim() ? 'Nhập tên hãng.' : undefined;

  const save = () => {
    setIsTried(true);
    if (!name.trim()) {
      document.getElementById('hang-ten')?.focus();
      return;
    }
    const typed = {
      name: name.trim(),
      description: description.trim() || null,
      active,
    };
    run(
      () =>
        brand
          ? updateAdminBrand(brand.id, {
              ...typed,
              slug: brand.slug,
              logoUrl: brand.logoUrl,
              websiteUrl: brand.websiteUrl,
              sortOrder: brand.sortOrder,
              seoTitle: brand.seoTitle,
              seoDescription: brand.seoDescription,
            })
          : createAdminBrand(typed),
      () => router.push(LIST)
    );
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-2xl gap-6"
    >
      <h1 className={pageTitle}>{brand ? `Sửa ${brand.name}` : 'Thêm hãng'}</h1>
      <Field id="hang-ten" label="Tên hãng" error={error}>
        <input
          id="hang-ten"
          type="text"
          maxLength={120}
          autoComplete="off"
          value={name}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby="hang-ten-ghi-chu"
          onChange={(event) => setName(event.target.value)}
          className={inputBox}
        />
      </Field>
      <Field id="hang-gioi-thieu" label="Giới thiệu" hint="Không bắt buộc.">
        <textarea
          id="hang-gioi-thieu"
          rows={3}
          maxLength={1000}
          value={description}
          aria-describedby="hang-gioi-thieu-ghi-chu"
          onChange={(event) => setDescription(event.target.value)}
          className={`${inputBox} py-3`}
        />
      </Field>
      <div className="flex items-center justify-between gap-4">
        <p className="font-bold">Hiện trên web</p>
        <Switch checked={active} label="Hiện trên web" onChange={setActive} />
      </div>

      {brand && (
        <button
          type="button"
          onClick={() => !isBusy && setIsRemoving(true)}
          className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
        >
          Xóa hãng này
        </button>
      )}
      {isRemoving && brand && (
        <ConfirmDialog
          title={`Xóa ${brand.name}?`}
          confirmLabel="Xóa hãng"
          onConfirm={() =>
            run(
              () => deleteAdminBrand(brand.id),
              () => router.push(LIST)
            )
          }
          onClose={() => setIsRemoving(false)}
        >
          <p>Xóa rồi không lấy lại được.</p>
        </ConfirmDialog>
      )}

      <SaveBar
        label={brand ? 'Lưu thay đổi' : 'Thêm hãng'}
        isBusy={isBusy}
        message={error ?? message}
      />
    </form>
  );
}
