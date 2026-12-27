'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing, inputBox } from '@/features/admin/goods/components/styles';
import { plainText } from '@/lib/plain-text';
import {
  type BrandResponse,
  fetchAdminBrands,
} from '../data/admin-taxonomy-api';

export function BrandList() {
  return (
    <LoadGate load={fetchAdminBrands}>
      {(brands) => <Brands brands={brands} />}
    </LoadGate>
  );
}

function Brands({ brands }: { brands: BrandResponse[] }) {
  const [words, setWords] = useState('');
  const wanted = plainText(words);
  const found = brands.filter(({ name }) => plainText(name).includes(wanted));

  if (brands.length === 0)
    return (
      <p className="max-w-2xl py-6 text-lg">
        Chưa có hãng nào. Có hãng thì khi đăng món sẽ chọn được, khách cũng tìm
        được theo tên hãng.
      </p>
    );
  return (
    <div className="mt-5 max-w-3xl">
      <input
        type="search"
        aria-label="Tìm hãng"
        placeholder="Tìm hãng"
        value={words}
        onChange={(event) => setWords(event.target.value)}
        className={inputBox}
      />
      {found.length === 0 && (
        <p role="status" className="py-6 text-lg">
          Không có hãng tên này.
        </p>
      )}
      <ul className="mt-2">
        {found.map((brand) => (
          <li
            key={brand.id}
            className="border-b-2 border-[var(--color-brand-soft)]"
          >
            <Link
              href={`/admin/brands/${brand.id}`}
              className={`block rounded-[var(--radius-control)] py-3.5 ${focusRing}`}
            >
              <span className="block break-words text-lg font-bold leading-snug">
                {brand.name}
              </span>
              {brand.description && (
                <span className="block break-words">{brand.description}</span>
              )}
              {!brand.active && (
                <span className="block text-[15px] font-medium text-[var(--color-price)]">
                  Đang ẩn
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
