'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { GoodsThumb } from '@/features/admin/goods/components/goods-thumb';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing, inputBox } from '@/features/admin/goods/components/styles';
import { plainText } from '@/lib/plain-text';
import {
  type CategoryResponse,
  fetchAdminCategories,
} from '../data/admin-taxonomy-api';

const rowLink = `flex min-w-0 flex-1 items-center gap-3 rounded-[var(--radius-control)] py-2 hover:bg-[var(--color-surface-subtle)] ${focusRing}`;

export function CategoryList() {
  return (
    <LoadGate load={fetchAdminCategories}>
      {(categories) => <Groups categories={categories} />}
    </LoadGate>
  );
}

/** Nhóm lớn kèm các nhóm con ngay bên dưới, đúng thứ tự khách thấy. */
function Groups({ categories }: { categories: CategoryResponse[] }) {
  const [words, setWords] = useState('');
  const wanted = plainText(words);
  const fits = ({ name }: CategoryResponse) => plainText(name).includes(wanted);
  const ids = new Set(categories.map(({ id }) => id));
  const groups = categories
    .filter(({ parentId }) => !parentId || !ids.has(parentId))
    .map((group) => {
      const inside = categories.filter(({ parentId }) => parentId === group.id);
      return {
        group,
        inside: fits(group) ? inside : inside.filter(fits),
        isEmpty: inside.length === 0,
      };
    })
    .filter(({ group, inside }) => fits(group) || inside.length > 0);

  return (
    <div className="mt-5 max-w-3xl">
      <input
        type="search"
        aria-label="Tìm danh mục"
        placeholder="Tìm danh mục"
        value={words}
        onChange={(event) => setWords(event.target.value)}
        className={inputBox}
      />
      {groups.length === 0 && (
        <p role="status" className="py-6 text-lg">
          {categories.length === 0
            ? 'Chưa có danh mục nào.'
            : 'Không có danh mục tên này.'}
        </p>
      )}
      <ul className="mt-2">
        {groups.map(({ group, inside, isEmpty }) => (
          <li
            key={group.id}
            className="border-b-2 border-[var(--color-brand-soft)] py-3"
          >
            <Row category={group} isGroup />
            {inside.length > 0 && (
              <ul className="ml-5 border-l-2 border-[var(--color-brand-soft)] pl-3 sm:ml-8 sm:grid sm:grid-cols-2 sm:gap-x-4">
                {inside.map((child) => (
                  <li key={child.id} className="min-w-0">
                    <Row category={child} />
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={`/admin/categories/new?trong=${group.id}`}
              className={`ml-5 inline-flex min-h-11 items-center rounded-[var(--radius-control)] pl-3 font-bold text-[var(--color-brand)] underline underline-offset-4 sm:ml-8 ${focusRing}`}
            >
              {isEmpty ? 'Thêm nhóm con đầu tiên' : 'Thêm nhóm con'}
              <span className="sr-only"> vào {group.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  category,
  isGroup = false,
}: {
  category: CategoryResponse;
  isGroup?: boolean;
}) {
  return (
    <Link href={`/admin/categories/${category.id}`} className={rowLink}>
      <GoodsThumb imageUrl={category.imageUrl} name={category.name} />
      <span className="min-w-0">
        <span
          className={`block break-words font-bold leading-snug ${isGroup ? 'text-xl text-[var(--color-brand)]' : 'text-[17px]'}`}
        >
          {category.name}
        </span>
        {!category.active && (
          <span className="block text-[15px] font-medium text-[var(--color-price)]">
            Đang ẩn
          </span>
        )}
        {!category.imageUrl && (
          <span className="block text-[15px] text-[var(--color-muted)]">
            Chưa chọn ảnh
          </span>
        )}
      </span>
    </Link>
  );
}
