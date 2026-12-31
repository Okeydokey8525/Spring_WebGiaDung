'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CloseIcon } from '@/components/layout/site-icons';
import { BodyEditor } from '@/features/admin/articles/components/body-editor';
import {
  type DraftPart,
  toDraft,
} from '@/features/admin/articles/model/body-draft';
import { useBodyPictures } from '@/features/admin/articles/use-body-pictures';
import { AdminError } from '@/features/admin/request';
import { type BodyPart, writeBody } from '@/features/articles/model/article';
import {
  type Goods,
  type CategoryChoice,
  type GoodsChoice,
  type SaveGoods,
  type SpecSuggestion,
  suggestCategory,
  suggestSpecs,
} from '../data/goods-api';
import {
  checkDraft,
  type DraftErrors,
  type GoodsDraft,
  type KindDraft,
  newKind,
  toSaveGoods,
  withSuggestions,
} from '../model/goods-draft';
import { Field, NumberInput, PriceField, Switch } from './fields';
import { CategoryChips } from './category-chips';
import { KindPhotos } from './kind-photos';
import { type Photo, PhotoPicker } from './photo-picker';
import { SpecFields } from './spec-fields';
import {
  focusRing,
  inputBox,
  mainButton,
  outlineButton,
} from './styles';

/** Phần kể thêm để giữ lại khi đang gõ dở. Ảnh chưa gửi lên thì không giữ được. */
const storyOf = (story: DraftPart[]) =>
  writeBody(
    story.flatMap((part): BodyPart[] =>
      'text' in part
        ? [{ text: part.text }]
        : part.picture.url
          ? [{ url: part.picture.url, caption: part.caption }]
          : []
    )
  );

export function GoodsForm({
  initial,
  categories,
  brands,
  isNew,
  onDraftChange,
  onSave,
  onSaved,
}: {
  initial: GoodsDraft;
  categories: CategoryChoice[];
  brands: GoodsChoice[];
  isNew: boolean;
  onDraftChange?: (draft: GoodsDraft) => void;
  onSave: (goods: SaveGoods) => Promise<Goods>;
  onSaved: (goods: Goods) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initial.images.map((url) => ({ key: url, url }))
  );
  const [story, setStory] = useState(() => toDraft(initial.description));
  const { openPicture, sendBody } = useBodyPictures();
  const [specSuggestions, setSpecSuggestions] = useState<SpecSuggestion[]>([]);
  const [reported, setReported] = useState<DraftErrors>({});
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  // Khóa ngay trong lần bấm đầu, không đợi màn hình vẽ lại.
  const saving = useRef(false);
  const [suggestion, setSuggestion] = useState<number | null>(null);
  const hasChosenCategory = useRef(initial.categoryId !== null);

  // Lỗi hiện ra khi bấm Đăng bán và tự mất ngay khi chỗ đó đã điền đúng.
  const current = checkDraft(draft);
  const errors = Object.fromEntries(
    Object.entries(reported).filter(([field]) => field in current)
  );
  const hasErrors = Object.keys(errors).length > 0;

  const isSending = photos.some((photo) => !photo.url && !photo.error);
  const set = (part: Partial<GoodsDraft>) =>
    setDraft((current) => ({ ...current, ...part }));
  const setKind = (index: number, part: Partial<KindDraft>) =>
    setDraft((current) => ({
      ...current,
      kinds: current.kinds.map((kind, i) =>
        i === index ? { ...kind, ...part } : kind
      ),
    }));

  useEffect(() => {
    onDraftChange?.({
      ...draft,
      description: storyOf(story),
      images: photos.flatMap((photo) => photo.url ?? []),
    });
  }, [draft, story, photos, onDraftChange]);

  // Danh mục nào hỏi thông số nấy. Gợi ý hỏng thì vẫn tự thêm dòng được.
  const { categoryId } = draft;
  useEffect(() => {
    if (categoryId === null) return;
    let isCurrent = true;
    suggestSpecs(categoryId)
      .then((found) => {
        if (!isCurrent) return;
        setSpecSuggestions(found);
        setDraft((current) => ({
          ...current,
          specs: withSuggestions(current.specs, found),
        }));
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [categoryId]);

  // Đoán danh mục theo tên. Người đăng đã tự chọn thì không đổi nữa.
  useEffect(() => {
    const name = draft.name.trim();
    if (hasChosenCategory.current || name.length < 2) return;
    let isCurrent = true;
    const timer = window.setTimeout(async () => {
      const guess = await suggestCategory(name).catch(() => null);
      if (!isCurrent || hasChosenCategory.current || guess === null) return;
      setSuggestion(guess);
      setDraft((current) => ({ ...current, categoryId: guess }));
    }, 400);
    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [draft.name]);

  const save = async (onSale: boolean) => {
    if (saving.current) return;
    const found = checkDraft(draft);
    setReported(found);
    const first = Object.keys(found)[0];
    if (first) {
      setMessage('');
      const field = document.getElementById(first);
      field?.closest('details')?.setAttribute('open', '');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
      return;
    }
    if (isSending) {
      setMessage('Ảnh đang tải lên, đợi một chút rồi bấm lại.');
      return;
    }
    if (photos.some((photo) => photo.error)) {
      setMessage('Có ảnh chưa tải được. Bấm Tải lại, hoặc bỏ ảnh đó.');
      return;
    }

    saving.current = true;
    setIsSaving(true);
    setMessage('');
    try {
      onSaved(
        await onSave(
          toSaveGoods(
            {
              ...draft,
              description: await sendBody(story),
              images: photos.flatMap((photo) => photo.url ?? []),
            },
            onSale
          )
        )
      );
    } catch (cause) {
      setMessage(
        cause instanceof AdminError
          ? cause.message
          : 'Chưa lưu được. Bấm lại giúp shop.'
      );
      saving.current = false;
      setIsSaving(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save(isNew || draft.onSale);
      }}
      className="grid max-w-2xl gap-6"
    >
      {!isNew && (
        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] py-2 pl-4 pr-2">
          <p className="font-bold">
            {draft.onSale
              ? 'Đang bán, khách thấy món này'
              : 'Đang ẩn, khách không thấy'}
          </p>
          <Switch
            checked={draft.onSale}
            label="Bán món này trên web"
            onChange={(onSale) => set({ onSale })}
          />
        </div>
      )}

      <PhotoPicker photos={photos} onChange={setPhotos} />

      <Field id="mon-ten" label="Tên món" error={errors['mon-ten']}>
        <input
          id="mon-ten"
          type="text"
          maxLength={200}
          autoComplete="off"
          value={draft.name}
          aria-invalid={Boolean(errors['mon-ten']) || undefined}
          aria-describedby="mon-ten-ghi-chu"
          onChange={(event) => set({ name: event.target.value })}
          className={inputBox}
        />
      </Field>

      {draft.hasKinds ? (
        <fieldset className="grid gap-3">
          <legend className="mb-1.5 font-bold">Các loại</legend>
          {draft.kinds.map((kind, index) => (
            <div
              key={kind.key}
              className="grid gap-4 rounded-[var(--radius-surface)] border-2 border-[var(--color-border)] p-4"
            >
              <Field
                id={`loai-${index}-ten`}
                label={`Loại ${index + 1}`}
                error={errors[`loai-${index}-ten`]}
              >
                <input
                  id={`loai-${index}-ten`}
                  type="text"
                  maxLength={200}
                  autoComplete="off"
                  placeholder="Cỡ lớn, màu xanh…"
                  value={kind.title}
                  aria-invalid={
                    Boolean(errors[`loai-${index}-ten`]) || undefined
                  }
                  aria-describedby={`loai-${index}-ten-ghi-chu`}
                  onChange={(event) =>
                    setKind(index, { title: event.target.value })
                  }
                  className={inputBox}
                />
              </Field>
              <PriceAndQuantity
                kind={kind}
                index={index}
                errors={errors}
                onChange={(part) => setKind(index, part)}
              />
              <OldPrice
                kind={kind}
                index={index}
                errors={errors}
                onChange={(part) => setKind(index, part)}
              />
              <KindPhotos
                photos={photos}
                kinds={draft.kinds}
                index={index}
                onChange={(kinds) => set({ kinds })}
              />
              {draft.kinds.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    set({ kinds: draft.kinds.filter((_, i) => i !== index) })
                  }
                  className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
                >
                  Bỏ loại này
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => set({ kinds: [...draft.kinds, newKind()] })}
            className={outlineButton}
          >
            Thêm một loại nữa
          </button>
          {draft.kinds.length === 1 && (
            <button
              type="button"
              onClick={() => set({ hasKinds: false })}
              className={`min-h-11 justify-self-start rounded-[var(--radius-control)] underline ${focusRing}`}
            >
              Món này chỉ có một loại
            </button>
          )}
        </fieldset>
      ) : (
        <div className="grid gap-3">
          <PriceAndQuantity
            kind={draft.kinds[0]}
            index={0}
            errors={errors}
            onChange={(part) => setKind(0, part)}
          />
          <button
            type="button"
            onClick={() =>
              set({
                hasKinds: true,
                kinds: [{ ...draft.kinds[0], title: '' }, newKind()],
              })
            }
            className={`min-h-11 justify-self-start rounded-[var(--radius-control)] text-left font-medium text-[var(--color-brand)] underline ${focusRing}`}
          >
            Món có nhiều cỡ hoặc nhiều màu?
          </button>
        </div>
      )}

      <fieldset
        id="mon-danh-muc"
        tabIndex={-1}
        className="focus:outline-none"
        aria-describedby="mon-danh-muc-ghi-chu"
      >
        <legend className="mb-1.5 font-bold">Danh mục</legend>
        <CategoryChips
          categories={categories}
          chosenId={draft.categoryId}
          onChoose={(categoryId) => {
            hasChosenCategory.current = true;
            setSuggestion(null);
            set({ categoryId });
          }}
        />
        <div id="mon-danh-muc-ghi-chu" role="status" className="text-[15px]">
          {categories.length === 0 && (
            <p className="mt-1.5">
              Shop chưa có danh mục nào.{' '}
              <Link href="/admin/categories" className="font-bold underline">
                Thêm danh mục
              </Link>
            </p>
          )}
          {suggestion !== null && suggestion === draft.categoryId && (
            <p className="mt-1.5 text-[var(--color-muted)]">
              Máy chọn theo tên món. Chưa đúng thì bấm mục khác.
            </p>
          )}
          {errors['mon-danh-muc'] && draft.categoryId === null && (
            <p className="mt-1.5 font-medium text-[var(--color-price)]">
              {errors['mon-danh-muc']}
            </p>
          )}
        </div>
      </fieldset>

      <details
        className="group rounded-[var(--radius-surface)] border-2 border-[var(--color-border)]"
        open={!isNew || undefined}
      >
        <summary
          className={`flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius-control)] px-4 font-bold text-[var(--color-brand)] [&::-webkit-details-marker]:hidden ${focusRing}`}
        >
          Ghi thêm: thông số, mô tả, {draft.hasKinds ? '' : 'giá cũ, '}
          cân nặng
          <CloseIcon
            aria-hidden="true"
            strokeWidth={3}
            className="shrink-0 rotate-45 transition-transform group-open:rotate-0"
          />
        </summary>
        <div className="grid gap-5 px-4 pb-5 pt-2">
          <SpecFields
            specs={draft.specs}
            suggestions={specSuggestions}
            errors={errors}
            onChange={(specs) => set({ specs })}
          />
          <Field id="mon-gioi-thieu" label="Một câu giới thiệu">
            <textarea
              id="mon-gioi-thieu"
              rows={2}
              maxLength={500}
              value={draft.shortDescription}
              onChange={(event) =>
                set({ shortDescription: event.target.value })
              }
              className={`${inputBox} py-3`}
            />
          </Field>
          <BodyEditor
            id="mon-mo-ta"
            label="Kể thêm về món"
            isShort
            draft={story}
            onChange={setStory}
            openPicture={openPicture}
          />
          {!draft.hasKinds && (
            <OldPrice
              kind={draft.kinds[0]}
              index={0}
              errors={errors}
              onChange={(part) => setKind(0, part)}
            />
          )}
          {brands.length > 0 && (
            <Field id="mon-hang" label="Hãng">
              <select
                id="mon-hang"
                value={draft.brandId ?? ''}
                onChange={(event) =>
                  set({ brandId: Number(event.target.value) || null })
                }
                className={inputBox}
              >
                <option value="">Không ghi hãng</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field
            id="mon-can-nang"
            label="Cân nặng cả hộp"
            hint="Để tính phí ship. Chưa cân thì để trống."
          >
            <NumberInput
              id="mon-can-nang"
              unit="gam"
              maxDigits={6}
              value={draft.weight}
              onChange={(weight) => set({ weight })}
            />
          </Field>
          <div className="grid grid-cols-3 gap-2.5">
            <Field id="mon-dai" label="Dài">
              <NumberInput
                id="mon-dai"
                unit="cm"
                maxDigits={3}
                value={draft.length}
                onChange={(length) => set({ length })}
              />
            </Field>
            <Field id="mon-rong" label="Rộng">
              <NumberInput
                id="mon-rong"
                unit="cm"
                maxDigits={3}
                value={draft.width}
                onChange={(width) => set({ width })}
              />
            </Field>
            <Field id="mon-cao" label="Cao">
              <NumberInput
                id="mon-cao"
                unit="cm"
                maxDigits={3}
                value={draft.height}
                onChange={(height) => set({ height })}
              />
            </Field>
          </div>
        </div>
      </details>

      <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
        <div className="max-w-[46rem] px-4 py-2.5 lg:px-8">
          <p
            role="alert"
            className="mb-2.5 rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] px-3.5 py-2 font-medium empty:hidden"
          >
            {hasErrors ? 'Còn chỗ chưa điền, xem dòng chữ đỏ.' : message}
          </p>
          <div className="flex gap-2.5">
            {isNew && (
              <button
                type="button"
                aria-disabled={isSaving}
                onClick={() => save(false)}
                className={outlineButton}
              >
                Để dành
              </button>
            )}
            <button
              type="submit"
              aria-disabled={isSaving}
              className={`${mainButton} flex-1`}
            >
              {isSaving ? 'Đang lưu…' : isNew ? 'Đăng bán' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

interface KindPartProps {
  kind: KindDraft;
  index: number;
  errors: DraftErrors;
  onChange: (part: Partial<KindDraft>) => void;
}

function PriceAndQuantity({ kind, index, errors, onChange }: KindPartProps) {
  const quantityId = `loai-${index}-so-luong`;
  return (
    <div className="grid grid-cols-[1.35fr_1fr] items-start gap-3">
      {kind.sku && (
        <p className="col-span-2 text-sm text-[var(--color-muted)]">
          SKU <code className="select-all break-all font-semibold">{kind.sku}</code>
        </p>
      )}
      <PriceField
        id={`loai-${index}-gia`}
        label="Giá bán"
        value={kind.price}
        error={errors[`loai-${index}-gia`]}
        onChange={(price) => onChange({ price })}
      />
      <Field id={quantityId} label="Đang có" error={errors[quantityId]}>
        <NumberInput
          id={quantityId}
          unit="cái"
          maxDigits={6}
          value={kind.quantity}
          invalid={Boolean(errors[quantityId])}
          onChange={(quantity) => onChange({ quantity })}
        />
      </Field>
    </div>
  );
}

function OldPrice({ kind, index, errors, onChange }: KindPartProps) {
  return (
    <PriceField
      id={`loai-${index}-gia-cu`}
      label="Giá cũ, nếu đang giảm giá"
      hint="Chỉ ghi giá shop đã từng bán thật."
      value={kind.oldPrice}
      error={errors[`loai-${index}-gia-cu`]}
      onChange={(oldPrice) => onChange({ oldPrice })}
    />
  );
}
