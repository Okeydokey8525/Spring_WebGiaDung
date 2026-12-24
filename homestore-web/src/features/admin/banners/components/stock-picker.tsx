'use client';

import React, { useRef, useState } from 'react';
import {
  focusRing,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import {
  loadStockPicture,
  stockPictures,
  stockUrl,
} from '../model/stock-pictures';

/** Chưa kịp chụp hàng thì lấy một ảnh có sẵn; chọn xong là có luôn cả ảnh máy tính và ảnh điện thoại. */
export function StockPicker({
  onPick,
}: {
  onPick: (wide: File, phone: File) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  // Bấm liền hai ảnh khi mạng chậm: chỉ ảnh bấm sau cùng được dùng.
  const latest = useRef('');

  const pick = async (name: string) => {
    latest.current = name;
    setHasFailed(false);
    try {
      const [wide, phone] = await Promise.all([
        loadStockPicture(name, 'may-tinh'),
        loadStockPicture(name, 'dien-thoai'),
      ]);
      if (latest.current !== name) return;
      onPick(wide, phone);
      setIsOpen(false);
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={outlineButton}
      >
        {isOpen ? 'Đóng ảnh có sẵn' : 'Chọn ảnh có sẵn'}
      </button>
      {isOpen && (
        <>
          <p className="mt-3">
            Ảnh minh họa, không phải hàng của shop. Có ảnh chụp thật thì nên
            dùng ảnh thật.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stockPictures.map(({ name, label }) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => pick(name)}
                  className={`block w-full rounded-[var(--radius-control)] text-left font-medium ${focusRing}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={stockUrl(name, 'dien-thoai')}
                    alt=""
                    width={1200}
                    height={900}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] object-cover"
                  />
                  <span className="mt-1 block">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p
        role="alert"
        className="mt-2 font-medium text-[var(--color-price)] empty:hidden"
      >
        {hasFailed ? 'Chưa lấy được ảnh. Bấm lại ảnh đó.' : ''}
      </p>
    </div>
  );
}
