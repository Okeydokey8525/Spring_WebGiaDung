'use client';

import React, { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { pictureAt } from '@/lib/picture-size';
import { createGoods, type Goods } from '../data/goods-api';
import {
  emptyDraft,
  type GoodsDraft,
  hasContent,
  readStoredDraft,
  storeDraft,
} from '../model/goods-draft';
import { GoodsForm } from './goods-form';
import { focusRing, mainButton, outlineButton, pageTitle } from './styles';
import { ChoicesGate } from './choices-gate';

/** AdminShell chỉ hiện trang sau khi biết người dùng là chủ shop, nên ở đây luôn có trình duyệt để đọc bản dở. */
export function GoodsCreate() {
  const [draft, setDraft] = useState(() => readStoredDraft() ?? emptyDraft());
  const [isResumed, setIsResumed] = useState(() => hasContent(draft));
  const [round, setRound] = useState(0);
  const [posted, setPosted] = useState<Goods | null>(null);
  const isPosted = useRef(false);

  const keepDraft = useCallback((next: GoodsDraft) => {
    if (!isPosted.current) storeDraft(hasContent(next) ? next : null);
  }, []);

  const startOver = () => {
    isPosted.current = false;
    storeDraft(null);
    setDraft(emptyDraft());
    setIsResumed(false);
    setPosted(null);
    setRound((current) => current + 1);
  };

  if (posted) return <PostedGoods goods={posted} onPostAnother={startOver} />;

  return (
    <>
      <h1 className={pageTitle}>Đăng món mới</h1>
      {isResumed && (
        <p className="mt-3 flex max-w-2xl flex-wrap items-center gap-x-3 rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-4 py-1">
          Món đăng dở lần trước vẫn còn.
          <button
            type="button"
            onClick={startOver}
            className={`min-h-11 rounded-[var(--radius-control)] font-bold underline ${focusRing}`}
          >
            Bỏ, đăng món khác
          </button>
        </p>
      )}
      <div className="mt-5">
        <ChoicesGate>
          {(choices) => (
            <GoodsForm
              key={round}
              {...choices}
              initial={draft}
              isNew
              onDraftChange={keepDraft}
              onSave={createGoods}
              onSaved={(goods) => {
                isPosted.current = true;
                storeDraft(null);
                setPosted(goods);
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </ChoicesGate>
      </div>
    </>
  );
}

function PostedGoods({
  goods,
  onPostAnother,
}: {
  goods: Goods;
  onPostAnother: () => void;
}) {
  const [shareNote, setShareNote] = useState('');

  const share = async () => {
    const url = `${window.location.origin}/products/${goods.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: goods.name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareNote('Đã chép đường dẫn. Dán vào bài Facebook hoặc Zalo.');
    } catch (cause) {
      // Người dùng tự đóng bảng chia sẻ thì không phải lỗi.
      if (!(cause instanceof DOMException && cause.name === 'AbortError'))
        setShareNote(`Chép tay đường dẫn này: ${url}`);
    }
  };

  return (
    <section className="max-w-xl">
      <h1 className={pageTitle} role="status">
        {goods.onSale ? 'Đã đăng bán' : 'Đã để dành'}
      </h1>
      <div className="mt-5 flex items-center gap-4 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] p-4">
        {goods.images[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pictureAt(goods.images[0], 200)}
            alt=""
            width={96}
            height={96}
            className="h-24 w-24 shrink-0 rounded-[var(--radius-control)] object-cover"
          />
        )}
        <div className="min-w-0">
          <p className="break-words text-lg font-bold">{goods.name}</p>
          <p className="mt-1">
            {goods.onSale
              ? 'Khách đã thấy món này trên web.'
              : 'Khách chưa thấy. Mở Hàng hóa rồi gạt sang Đang bán khi muốn bán.'}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={onPostAnother} className={mainButton}>
          Đăng món nữa
        </button>
        {goods.onSale && (
          <button type="button" onClick={share} className={outlineButton}>
            Chia sẻ lên Facebook, Zalo
          </button>
        )}
        {goods.onSale && (
          <Link href={`/products/${goods.slug}`} className={outlineButton}>
            Xem trên web
          </Link>
        )}
        <Link href="/admin/products" className={outlineButton}>
          Về danh sách hàng
        </Link>
      </div>
      <p role="status" className="mt-3 break-words font-medium empty:hidden">
        {shareNote}
      </p>
    </section>
  );
}
