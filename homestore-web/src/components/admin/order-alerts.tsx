'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

interface PendingOrders {
  count: number;
  latestId: number | null;
  latestNumber: string | null;
}

export function OrderAlerts() {
  const [pending, setPending] = useState<PendingOrders | null>(null);
  const [failed, setFailed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unavailable' | null>(null);
  const seen = useRef<number | null>(null);
  const firstCheck = useRef(true);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const response = await fetch('/api/backend/v1/admin/orders/alerts', {
          cache: 'no-store', signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          controller.abort();
          setPending(null);
          return;
        }
        if (!response.ok) throw new Error('Order alert request failed');
        const next = (await response.json()) as PendingOrders;
        if (controller.signal.aborted) return;
        setPending(next);
        setFailed(false);
        if (firstCheck.current) {
          setPermission(typeof Notification === 'undefined' ? 'unavailable' : Notification.permission);
        } else if (next.latestId !== null && next.latestId > (seen.current ?? 0)
                   && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            const notice = new Notification('Gia Dụng Trâm Ank có đơn mới', {
              body: next.latestNumber ?? 'Mở quản trị để xem đơn hàng.', tag: 'tram-ank-new-order',
            });
            notice.onclick = () => { window.focus(); window.location.assign('/admin/orders'); };
          } catch {
            // Some mobile browsers only allow notifications sent by a service worker.
            setPermission('unavailable');
          }
        }
        if (next.latestId !== null) seen.current = Math.max(seen.current ?? 0, next.latestId);
        firstCheck.current = false;
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        busy = false;
      }
    };
    void refresh();
    const timer = window.setInterval(() => { if (!controller.signal.aborted) void refresh(); }, 25_000);
    const onFocus = () => { if (!controller.signal.aborted) void refresh(); };
    window.addEventListener('focus', onFocus);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  async function enable() {
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      setPermission('unavailable');
    }
  }

  if (!pending && !failed) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-brand-soft)] px-4 py-2.5 text-sm lg:px-8">
      <Link href="/admin/orders" className="min-h-8 content-center font-semibold text-[var(--color-brand)]">
        <span aria-live="polite">{failed ? 'Chưa cập nhật được số đơn' : `${pending?.count ?? 0} đơn web chờ xác nhận`}</span>
      </Link>
      {permission === 'default' && <button className="min-h-8 font-medium underline" type="button" onClick={enable}>
        Bật báo đơn trên trình duyệt
      </button>}
      {permission === 'granted' && <span>Đang báo đơn khi mở quản trị</span>}
    </div>
  );
}
