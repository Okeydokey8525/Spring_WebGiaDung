'use client';

import React, { useRef, useState } from 'react';
import { Switch } from '@/features/admin/goods/components/fields';
import { errorBox } from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import { type ShopSettings, switchOrdering } from '../data/shop-api';

/** Gạt là có tác dụng ngay, không chờ nút Lưu của phần thông tin bên dưới. */
export function OrderingSwitch({
  shop,
  onChange,
}: {
  shop: ShopSettings;
  onChange: (shop: ShopSettings) => void;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState('');
  const isRunning = useRef(false);

  const change = async (isOpen: boolean) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setMessage('');
    try {
      onChange(await switchOrdering(isOpen));
    } catch (cause) {
      setMessage(
        cause instanceof AdminError
          ? cause.message
          : 'Chưa đổi được. Bấm lại giúp shop.'
      );
    }
    isRunning.current = false;
    setIsBusy(false);
  };

  return (
    <section className="rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-4 lg:p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold">Cho khách đặt hàng trên web</h2>
        <Switch
          checked={shop.isOrderingOpen}
          label="Cho khách đặt hàng trên web"
          busy={isBusy}
          onChange={change}
        />
      </div>
      <p role="status" className="mt-1">
        {shop.isOrderingOpen
          ? 'Đang bật: khách bỏ món vào giỏ rồi đặt được.'
          : 'Đang tắt: khách chỉ xem hàng, muốn mua thì gọi hoặc nhắn Zalo.'}
      </p>
      {!shop.isOrderingOpen && (
        <p className="mt-2">
          Trước khi bật cho khách thật, web phải thông báo với cơ quan quản lý.
          Hỏi Sở Công Thương của tỉnh để làm đúng.
        </p>
      )}
      {!shop.isOrderingOpen && !shop.phone && !shop.zalo && (
        <p className={`${errorBox} mt-3`}>
          Chưa có số điện thoại hay Zalo nên khách chưa có cách nào hỏi mua.
          Điền ở ngay bên dưới.
        </p>
      )}
      <p role="alert" className={`${errorBox} mt-3 empty:hidden`}>
        {message}
      </p>
    </section>
  );
}
