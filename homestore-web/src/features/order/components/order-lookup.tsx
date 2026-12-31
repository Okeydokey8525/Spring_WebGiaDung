'use client';

import React, { useEffect, useState } from 'react';
import {
  fetchOrderByOrderNumber,
  getRecentOrderPhone,
  lookupOrder,
} from '../data/order-api';
import type { Order } from '../model/order';
import { OrderDetailView } from './order-detail-view';

const inputClass =
  'mt-1.5 h-12 w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 text-base text-[var(--color-primary)] outline-none focus:border-[var(--color-brand)] focus:ring-1 focus:ring-[var(--color-brand)]';

export function OrderLookup({ orderNumber = '' }: { orderNumber?: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [justPlaced, setJustPlaced] = useState(false);
  const [isLoading, setIsLoading] = useState(orderNumber !== '');
  const [isSearching, setIsSearching] = useState(false);
  const [numberInput, setNumberInput] = useState(orderNumber);
  const [phoneInput, setPhoneInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!orderNumber) return;
    let isCurrent = true;

    (async () => {
      const recentPhone = getRecentOrderPhone(orderNumber);
      const owned = await fetchOrderByOrderNumber(orderNumber);
      const found = owned ?? (recentPhone
        ? await lookupOrder(orderNumber, recentPhone).catch(() => null)
        : null);
      if (!isCurrent) return;
      setOrder(found);
      setJustPlaced(recentPhone !== null);
      setIsLoading(false);
    })();

    return () => {
      isCurrent = false;
    };
  }, [orderNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSearching(true);
      setErrorMessage(null);
      setOrder(await lookupOrder(numberInput.trim(), phoneInput.trim()));
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Không tra cứu được đơn hàng.');
    } finally {
      setIsSearching(false);
    }
  };

  if (isLoading) {
    return (
      <p role="status" className="py-24 text-center text-sm text-[var(--color-muted)]">
        Đang tải đơn hàng...
      </p>
    );
  }

  if (order) {
    return <OrderDetailView order={order} justPlaced={justPlaced} />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-md rounded-[var(--radius-surface-large)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-subtle)]"
    >
      <h1 className="text-2xl font-semibold text-[var(--color-brand-hover)]">Tra cứu đơn hàng</h1>
      <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
        Nhập mã đơn và số điện thoại đã dùng khi đặt hàng.
      </p>

      <label className="mt-5 block text-sm font-semibold text-[var(--color-primary)]">
        Mã đơn hàng
        <input
          type="text"
          required
          autoCapitalize="characters"
          autoComplete="off"
          value={numberInput}
          onChange={(e) => setNumberInput(e.target.value)}
          className={inputClass}
        />
      </label>

      <label className="mt-4 block text-sm font-semibold text-[var(--color-primary)]">
        Số điện thoại
        <input
          type="tel"
          required
          autoComplete="tel"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          className={inputClass}
        />
      </label>

      {errorMessage && (
        <p
          role="alert"
          className="mt-4 rounded-[var(--radius-control)] border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSearching}
        className="mt-5 h-12 w-full rounded-[var(--radius-control)] bg-[var(--color-brand-hover)] px-6 font-bold text-white transition-colors hover:bg-[var(--color-brand)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:opacity-50"
      >
        {isSearching ? 'Đang tìm...' : 'Xem đơn hàng'}
      </button>
    </form>
  );
}
