'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field } from '@/features/admin/goods/components/fields';
import {
  choiceChip,
  focusRing,
  inputBox,
  mainButton,
} from '@/features/admin/goods/components/styles';
import type { GoodsChoice } from '@/features/admin/goods/data/goods-api';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { AdminError } from '@/features/admin/request';
import { addDays, todayDate } from '@/lib/format-date';
import {
  createPromotion,
  type Promotion,
  type PromotionGoods,
  removePromotion,
  updatePromotion,
} from '../data/promotion-api';
import {
  checkPromotion,
  promotionTime,
  type PromotionDraft,
  reducedPrice,
  toDraft,
  toRequest,
} from '../model/promotion-draft';
import { GoodsAdder } from './goods-adder';
import { ReducedGoods } from './reduced-goods';

const LIST = '/admin/promotions';
const MAX_NAME = 80;
const PERCENTS = [10, 15, 20, 30, 40, 50];
/** Số ngày tính cả ngày bắt đầu. */
const LENGTHS = [
  { days: 1, label: '1 ngày' },
  { days: 3, label: '3 ngày' },
  { days: 7, label: '1 tuần' },
  { days: 14, label: '2 tuần' },
];

const heading =
  'font-editorial text-2xl font-extrabold text-[var(--color-brand)]';

export function PromotionForm({
  promotion,
  categories,
}: {
  promotion?: Promotion;
  categories: GoodsChoice[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => toDraft(promotion));
  /** Mức giảm chung; món thêm sau cũng tự tính theo mức này. */
  const [percent, setPercent] = useState<number | null>(null);
  const [reported, setReported] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // State chỉ đổi ở lần vẽ sau; ref chặn ngay cả khi bấm liền mấy cái.
  const isRunning = useRef(false);

  const current = checkPromotion(draft);
  const errors = Object.fromEntries(
    Object.entries(current).filter(([field]) => field in reported)
  );
  const set = (part: Partial<PromotionDraft>) =>
    setDraft((before) => ({ ...before, ...part }));

  const pricesAt = (goods: PromotionGoods[], by: number) =>
    Object.fromEntries(
      goods
        .flatMap(({ kinds }) => kinds)
        .map(({ variantId, price }) => [
          variantId,
          String(reducedPrice(price, by)),
        ])
    );

  const addGoods = (goods: PromotionGoods[]) =>
    setDraft((before) => {
      const taken = new Set(before.goods.map(({ productId }) => productId));
      const fresh = goods.filter(({ productId }) => !taken.has(productId));
      return {
        ...before,
        goods: [...before.goods, ...fresh],
        prices: {
          ...before.prices,
          ...(percent ? pricesAt(fresh, percent) : {}),
        },
      };
    });

  const removeGoods = (productId: number) =>
    setDraft((before) => ({
      ...before,
      goods: before.goods.filter((goods) => goods.productId !== productId),
    }));

  const run = async (work: () => Promise<unknown>) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setMessage('');
    try {
      await work();
      router.push(LIST);
    } catch (cause) {
      setMessage(
        cause instanceof AdminError
          ? cause.message
          : 'Chưa lưu được. Bấm lại giúp shop.'
      );
      setIsBusy(false);
      isRunning.current = false;
    }
  };

  const save = () => {
    if (isBusy) return;
    setReported(current);
    const first = Object.keys(current)[0];
    if (first) {
      const field = document.getElementById(first);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
      return;
    }
    const body = toRequest(draft);
    run(() =>
      promotion ? updatePromotion(promotion.id, body) : createPromotion(body)
    );
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-2xl gap-9"
    >
      <section>
        <h2 className={heading}>Món giảm giá</h2>
        <div className="mt-3">
          <GoodsAdder
            categories={categories}
            taken={new Set(draft.goods.map(({ productId }) => productId))}
            invalid={'giam-mon' in errors}
            onAdd={addGoods}
          />
          {errors['giam-mon'] && (
            <p className="mt-1.5 font-medium text-[var(--color-price)]">
              {errors['giam-mon']}
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className={heading}>Giảm bao nhiêu</h2>
        <fieldset className="mt-3">
          <legend className="mb-1.5">
            Bấm một mức để tính giá cho mọi món. Sau đó sửa riêng từng món được.
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {PERCENTS.map((option) => (
              <label key={option} className={choiceChip}>
                <input
                  type="radio"
                  name="giam-muc"
                  className="sr-only"
                  checked={percent === option}
                  onChange={() => {
                    setPercent(option);
                    set({
                      prices: {
                        ...draft.prices,
                        ...pricesAt(draft.goods, option),
                      },
                    });
                  }}
                />
                {option}%
              </label>
            ))}
          </div>
        </fieldset>
        {draft.goods.length > 0 && (
          <>
            <p className="mt-5 font-bold" role="status">
              {draft.goods.length} món trong đợt này
            </p>
            <ReducedGoods
              goods={draft.goods}
              prices={draft.prices}
              errors={errors}
              onPrice={(variantId, digits) =>
                set({ prices: { ...draft.prices, [variantId]: digits } })
              }
              onRemove={removeGoods}
            />
          </>
        )}
      </section>

      <section className="grid gap-5">
        <h2 className={heading}>Tên và ngày</h2>
        <Field
          id="giam-ten"
          label="Tên đợt giảm giá"
          hint="Khách thấy tên này ở trang chủ. Ví dụ: Xả hàng cuối năm."
          error={errors['giam-ten']}
        >
          <input
            id="giam-ten"
            type="text"
            maxLength={MAX_NAME}
            autoComplete="off"
            value={draft.name}
            aria-invalid={'giam-ten' in errors || undefined}
            aria-describedby="giam-ten-ghi-chu"
            onChange={(event) => set({ name: event.target.value })}
            className={inputBox}
          />
        </Field>

        <div className="grid items-start gap-x-3 gap-y-5 sm:grid-cols-2">
          <Field
            id="giam-bat-dau"
            label="Giảm từ ngày"
            error={errors['giam-bat-dau']}
          >
            <input
              id="giam-bat-dau"
              type="date"
              value={draft.startsOn}
              aria-invalid={'giam-bat-dau' in errors || undefined}
              aria-describedby="giam-bat-dau-ghi-chu"
              onChange={(event) => set({ startsOn: event.target.value })}
              className={inputBox}
            />
          </Field>
          <Field
            id="giam-ket-thuc"
            label="Đến hết ngày"
            error={errors['giam-ket-thuc']}
          >
            <input
              id="giam-ket-thuc"
              type="date"
              min={draft.startsOn || undefined}
              value={draft.endsOn}
              aria-invalid={'giam-ket-thuc' in errors || undefined}
              aria-describedby="giam-ket-thuc-ghi-chu"
              onChange={(event) => set({ endsOn: event.target.value })}
              className={inputBox}
            />
          </Field>
        </div>
        <div role="group" aria-label="Chọn nhanh số ngày giảm giá">
          <div className="flex flex-wrap gap-2.5">
            {LENGTHS.map(({ days, label }) => {
              const start = draft.startsOn || todayDate();
              const end = addDays(start, days - 1);
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={draft.endsOn === end}
                  onClick={() => set({ startsOn: start, endsOn: end })}
                  className={`min-h-12 rounded-[var(--radius-control)] border-2 border-[var(--color-border-strong)] px-4 font-medium hover:border-[var(--color-brand)] aria-pressed:border-[var(--color-brand)] aria-pressed:bg-[var(--color-brand)] aria-pressed:text-white ${focusRing}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {draft.startsOn && draft.endsOn && !current['giam-ket-thuc'] && (
          <p className="font-medium text-[var(--color-brand)]">
            {promotionTime(draft.startsOn, draft.endsOn)}. Hết ngày cuối, giá tự
            về như cũ.
          </p>
        )}
      </section>

      {promotion && (
        <button
          type="button"
          onClick={() => !isBusy && setIsRemoving(true)}
          className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
        >
          {promotion.status === 'RUNNING'
            ? 'Dừng giảm giá ngay'
            : 'Xóa đợt giảm giá này'}
        </button>
      )}

      {isRemoving && promotion && (
        <ConfirmDialog
          title={
            promotion.status === 'RUNNING'
              ? 'Dừng giảm giá ngay?'
              : 'Xóa đợt giảm giá này?'
          }
          confirmLabel={
            promotion.status === 'RUNNING' ? 'Dừng giảm giá' : 'Xóa'
          }
          onConfirm={() => run(() => removePromotion(promotion.id))}
          onClose={() => setIsRemoving(false)}
        >
          <p>
            Đợt này mất khỏi danh sách và các món về giá thường. Đơn khách đã
            đặt vẫn giữ giá lúc đặt.
          </p>
        </ConfirmDialog>
      )}

      <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
        <div className="max-w-[46rem] px-4 py-2.5 lg:px-8">
          <p
            role="alert"
            className="mb-2.5 rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] px-3.5 py-2 font-medium empty:hidden"
          >
            {Object.keys(errors).length > 0
              ? 'Còn chỗ chưa đúng, xem dòng chữ đỏ.'
              : message}
          </p>
          <button
            type="submit"
            aria-disabled={isBusy}
            className={`${mainButton} w-full`}
          >
            {isBusy
              ? 'Đang lưu…'
              : promotion
                ? 'Lưu thay đổi'
                : 'Đăng đợt giảm giá'}
          </button>
        </div>
      </div>
    </form>
  );
}
