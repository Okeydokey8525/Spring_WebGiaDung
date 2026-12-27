'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Field } from '@/features/admin/goods/components/fields';
import {
  choiceChip,
  focusRing,
  inputBox,
  mainButton,
} from '@/features/admin/goods/components/styles';
import {
  type GoodsChoice,
  uploadPhoto,
} from '@/features/admin/goods/data/goods-api';
import { preparePhoto } from '@/features/admin/goods/data/prepare-photo';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { AdminError } from '@/features/admin/request';
import {
  type Banner,
  type BannerPlace,
  createBanner,
  removeBanner,
  updateBanner,
} from '../data/banner-api';
import {
  type BannerDraft,
  checkBanner,
  COMPUTER_RATIO,
  PHONE_RATIO,
  type Picture,
  showingTime,
  toDraft,
} from '../model/banner-draft';
import { GoodsFinder } from './goods-finder';
import { PictureSlot } from './picture-slot';
import { StockPicker } from './stock-picker';

const LIST = '/admin/banners';
const MAX_TITLE = 80;

const spots: { key: BannerPlace; label: string }[] = [
  { key: 'MAIN', label: 'Banner lớn ở giữa' },
  { key: 'SIDE', label: 'Banner đứng hai bên' },
];

const places: { key: BannerDraft['opens']; label: string }[] = [
  { key: 'all', label: 'Tất cả các món' },
  { key: 'discounts', label: 'Hàng đang giảm giá' },
  { key: 'category', label: 'Một danh mục' },
  { key: 'product', label: 'Một món' },
];

export function BannerForm({
  banner,
  categories,
}: {
  banner?: Banner;
  categories: GoodsChoice[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => toDraft(banner));
  const [reported, setReported] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // State chỉ đổi ở lần vẽ sau; ref chặn ngay cả khi bấm liền mấy cái.
  const isRunning = useRef(false);
  // Đã tự chọn ảnh điện thoại thì đổi ảnh lớn không đè lên nữa.
  const hasOwnPhone = useRef(false);
  const previews = useRef<string[]>([]);
  // Mạng rớt giữa chừng rồi bấm lại: ảnh nào đã lên thì không gửi lần nữa.
  const sent = useRef(new WeakMap<Picture, string>());

  useEffect(() => {
    const opened = previews.current;
    return () => opened.forEach((preview) => URL.revokeObjectURL(preview));
  }, []);

  const current = checkBanner(draft);
  const errors = Object.fromEntries(
    Object.entries(reported).filter(([field]) => field in current)
  );
  const set = (part: Partial<BannerDraft>) =>
    setDraft((before) => ({ ...before, ...part }));

  const newPicture = (file: File): Picture => {
    const src = URL.createObjectURL(file);
    previews.current.push(src);
    return { src, file, position: 50 };
  };

  const send = async (picture: Picture, ratio: number): Promise<string> => {
    const url = picture.url ?? sent.current.get(picture);
    if (url) return url;
    const photo = await preparePhoto(picture.file as File, {
      ratio,
      position: picture.position,
    });
    const uploaded = await uploadPhoto(photo);
    sent.current.set(picture, uploaded);
    return uploaded;
  };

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
    const found = checkBanner(draft);
    setReported(found);
    const first = Object.keys(found)[0];
    if (first || !draft.wide || !draft.phone) {
      const field = document.getElementById(first);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
      return;
    }
    const { wide, phone } = draft;
    run(async () => {
      const body = {
        title: draft.title.trim(),
        place: draft.place,
        wideImageUrl: await send(wide, COMPUTER_RATIO[draft.place]),
        phoneImageUrl: await send(phone, PHONE_RATIO),
        categoryId: draft.opens === 'category' ? draft.categoryId : null,
        productId:
          draft.opens === 'product' ? (draft.product?.id ?? null) : null,
        opensDiscounts: draft.opens === 'discounts',
        startsOn: draft.startsOn,
        endsOn: draft.endsOn || null,
      };
      return banner ? updateBanner(banner.id, body) : createBanner(body);
    });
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
      <fieldset>
        <legend className="mb-1.5 font-bold">Chỗ hiện trên trang chủ</legend>
        <div className="flex flex-wrap gap-2.5">
          {spots.map(({ key, label }) => (
            <label key={key} className={choiceChip}>
              <input
                type="radio"
                name="banner-cho"
                className="sr-only"
                checked={draft.place === key}
                onChange={() => set({ place: key })}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[15px]">
          {draft.place === 'MAIN'
            ? 'Có nhiều banner lớn thì chúng lần lượt trượt qua, tối đa 5 cái.'
            : 'Một cái bên trái, một cái bên phải banner lớn. Trên điện thoại khách vuốt sang là thấy.'}
        </p>
      </fieldset>

      <div className="grid gap-5">
        <div className={draft.place === 'SIDE' ? 'max-w-60' : undefined}>
          <PictureSlot
            id="banner-anh"
            label="Ảnh trên máy tính"
            ratio={COMPUTER_RATIO[draft.place]}
            picture={draft.wide}
            invalid={'banner-anh' in errors}
            onPick={(file) => {
              const wide = newPicture(file);
              set(
                hasOwnPhone.current ? { wide } : { wide, phone: { ...wide } }
              );
            }}
            onMove={(position) =>
              draft.wide && set({ wide: { ...draft.wide, position } })
            }
          />
        </div>
        {errors['banner-anh'] && (
          <p className="-mt-3 text-[15px] font-medium text-[var(--color-price)]">
            {errors['banner-anh']}
          </p>
        )}
        <StockPicker
          onPick={(wide, phone) => {
            hasOwnPhone.current = true;
            // Ảnh có sẵn không có bản đứng; bản điện thoại cao hơn nên cắt đứng nét hơn.
            set({
              wide: newPicture(draft.place === 'SIDE' ? phone : wide),
              phone: newPicture(phone),
            });
          }}
        />
        {draft.phone && (
          <div className="max-w-xs">
            <PictureSlot
              id="banner-anh-dien-thoai"
              label="Ảnh trên điện thoại"
              ratio={PHONE_RATIO}
              picture={draft.phone}
              onPick={(file) => {
                hasOwnPhone.current = true;
                set({ phone: newPicture(file) });
              }}
              onMove={(position) =>
                draft.phone && set({ phone: { ...draft.phone, position } })
              }
            />
          </div>
        )}
      </div>

      <Field
        id="banner-cau"
        label="Câu ghi trên banner"
        hint={`Khách đọc câu này cạnh ảnh. Tối đa ${MAX_TITLE} chữ cái.`}
        error={errors['banner-cau']}
      >
        <input
          id="banner-cau"
          type="text"
          maxLength={MAX_TITLE}
          autoComplete="off"
          value={draft.title}
          aria-invalid={'banner-cau' in errors || undefined}
          aria-describedby="banner-cau-ghi-chu"
          onChange={(event) => set({ title: event.target.value })}
          className={inputBox}
        />
      </Field>

      <fieldset>
        <legend className="mb-1.5 font-bold">Khách bấm vào thì mở</legend>
        <div className="flex flex-wrap gap-2.5">
          {places.map(({ key, label }) => (
            <label key={key} className={choiceChip}>
              <input
                type="radio"
                name="banner-mo"
                className="sr-only"
                checked={draft.opens === key}
                onChange={() => set({ opens: key })}
              />
              {label}
            </label>
          ))}
        </div>
        {draft.opens === 'category' && (
          <div className="mt-3">
            <select
              id="banner-danh-muc"
              aria-label="Danh mục"
              value={draft.categoryId ?? ''}
              aria-invalid={'banner-danh-muc' in errors || undefined}
              onChange={(event) =>
                set({ categoryId: Number(event.target.value) || null })
              }
              className={inputBox}
            >
              <option value="">Chọn danh mục</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        )}
        {draft.opens === 'product' && (
          <div className="mt-3">
            <GoodsFinder
              id="banner-mon"
              chosen={draft.product}
              invalid={'banner-mon' in errors}
              onChoose={(product) => set({ product })}
            />
          </div>
        )}
        <p className="mt-1.5 text-[15px] font-medium text-[var(--color-price)] empty:hidden">
          {errors['banner-danh-muc'] ?? errors['banner-mon']}
        </p>
      </fieldset>

      <div>
        <div className="grid items-start gap-x-3 gap-y-5 sm:grid-cols-2">
          <Field
            id="banner-bat-dau"
            label="Hiện từ ngày"
            error={errors['banner-bat-dau']}
          >
            <input
              id="banner-bat-dau"
              type="date"
              value={draft.startsOn}
              aria-invalid={'banner-bat-dau' in errors || undefined}
              aria-describedby="banner-bat-dau-ghi-chu"
              onChange={(event) => set({ startsOn: event.target.value })}
              className={inputBox}
            />
          </Field>
          <Field
            id="banner-ket-thuc"
            label="Đến hết ngày"
            hint="Chưa định ngày thì để trống."
            error={errors['banner-ket-thuc']}
          >
            <input
              id="banner-ket-thuc"
              type="date"
              min={draft.startsOn || undefined}
              value={draft.endsOn}
              aria-invalid={'banner-ket-thuc' in errors || undefined}
              aria-describedby="banner-ket-thuc-ghi-chu"
              onChange={(event) => set({ endsOn: event.target.value })}
              className={inputBox}
            />
          </Field>
        </div>
        {draft.startsOn && !current['banner-ket-thuc'] && (
          <p className="mt-3 font-medium text-[var(--color-brand)]">
            {showingTime(draft.startsOn, draft.endsOn || null)}.
          </p>
        )}
      </div>

      {banner && (
        <button
          type="button"
          onClick={() => !isBusy && setIsRemoving(true)}
          className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
        >
          Gỡ banner này
        </button>
      )}

      {isRemoving && banner && (
        <ConfirmDialog
          title="Gỡ banner này?"
          confirmLabel="Gỡ banner"
          onConfirm={() => run(() => removeBanner(banner.id))}
          onClose={() => setIsRemoving(false)}
        >
          <p>
            Banner mất khỏi web và khỏi danh sách. Muốn dùng lại phải đăng mới.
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
              ? 'Còn chỗ chưa điền, xem dòng chữ đỏ.'
              : message}
          </p>
          <button
            type="submit"
            aria-disabled={isBusy}
            className={`${mainButton} w-full`}
          >
            {isBusy ? 'Đang lưu…' : banner ? 'Lưu thay đổi' : 'Đăng banner'}
          </button>
        </div>
      </div>
    </form>
  );
}
