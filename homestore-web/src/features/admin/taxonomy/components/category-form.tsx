'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PictureSlot } from '@/features/admin/banners/components/picture-slot';
import { StockPicker } from '@/features/admin/banners/components/stock-picker';
import {
  COMPUTER_RATIO,
  PHONE_RATIO,
  type Picture,
} from '@/features/admin/banners/model/banner-draft';
import { Field, Switch } from '@/features/admin/goods/components/fields';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { SaveBar } from '@/features/admin/goods/components/save-bar';
import {
  focusRing,
  inputBox,
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { uploadPhoto } from '@/features/admin/goods/data/goods-api';
import { preparePhoto } from '@/features/admin/goods/data/prepare-photo';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { useSaving } from '@/features/admin/use-saving';
import {
  type CategoryResponse,
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  fetchCategorySpecs,
  saveCategoryPictures,
  saveCategorySpecs,
  updateAdminCategory,
} from '../data/admin-taxonomy-api';

const LIST = '/admin/categories';
const MAX_SPECS = 6;
const heading =
  'font-editorial text-[26px] font-extrabold leading-tight text-[var(--color-brand)]';

const stored = (url: string | null = null): Picture | null =>
  url ? { src: url, url, position: 50 } : null;

/** Thiếu `id` là thêm mới; `parentId` là nhóm lớn chọn sẵn cho nhóm con mới. */
export function CategoryEditor({
  id,
  parentId,
}: {
  id?: number;
  parentId?: number;
}) {
  const load = useCallback(
    async () => ({
      all: await fetchAdminCategories(),
      specs: id ? await fetchCategorySpecs(id) : [],
    }),
    [id]
  );

  return (
    <LoadGate load={load}>
      {({ all, specs }) => {
        const category = all.find((item) => item.id === id);
        if (id && !category)
          return <p className="text-lg">Danh mục này không còn nữa.</p>;
        return (
          <CategoryForm
            all={all}
            category={category}
            savedSpecs={specs}
            firstParentId={all.find((item) => item.id === parentId)?.id ?? null}
          />
        );
      }}
    </LoadGate>
  );
}

function CategoryForm({
  all,
  category,
  savedSpecs,
  firstParentId,
}: {
  all: CategoryResponse[];
  category?: CategoryResponse;
  savedSpecs: string[];
  firstParentId: number | null;
}) {
  const router = useRouter();
  const { run, message, isBusy } = useSaving();
  const [name, setName] = useState(category?.name ?? '');
  const [parentId, setParentId] = useState(
    category ? category.parentId : firstParentId
  );
  const [description, setDescription] = useState(category?.description ?? '');
  const [specs, setSpecs] = useState(savedSpecs.join('\n'));
  const [active, setActive] = useState(category?.active ?? true);
  const [tile, setTile] = useState(() => stored(category?.imageUrl));
  const [wide, setWide] = useState(() => stored(category?.bannerUrl));
  const [phone, setPhone] = useState(() => stored(category?.bannerPhoneUrl));
  const [isTried, setIsTried] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const hasOwnPhone = useRef(false);
  const opened = useRef<string[]>([]);
  // Mạng rớt giữa chừng rồi bấm lại: ảnh đã lên không gửi lại, danh mục đã tạo không tạo thêm cái nữa.
  const sent = useRef(new WeakMap<Picture, string>());
  const created = useRef<CategoryResponse>(undefined);

  useEffect(() => {
    const previews = opened.current;
    return () => previews.forEach((src) => URL.revokeObjectURL(src));
  }, []);

  const hasChildren = all.some((item) => item.parentId === category?.id);
  const groups = all.filter(
    (item) =>
      item.id !== category?.id && (!item.parentId || item.id === parentId)
  );
  const specNames = [
    ...new Set(
      specs
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    ),
  ];
  const errors = {
    name: name.trim() ? undefined : 'Nhập tên danh mục.',
    specs:
      specNames.length > MAX_SPECS
        ? `Nhiều nhất ${MAX_SPECS} dòng, đang có ${specNames.length}.`
        : undefined,
  };
  const shown: Partial<typeof errors> = isTried ? errors : {};

  const picked = (file: File): Picture => {
    const src = URL.createObjectURL(file);
    opened.current.push(src);
    return { src, file, position: 50 };
  };

  const send = async (picture: Picture | null, ratio: number) => {
    if (!picture) return null;
    const known = picture.url ?? sent.current.get(picture);
    if (known || !picture.file) return known ?? null;
    const url = await uploadPhoto(
      await preparePhoto(picture.file, { ratio, position: picture.position })
    );
    sent.current.set(picture, url);
    return url;
  };

  const save = () => {
    setIsTried(true);
    const wrong = errors.name
      ? 'danh-muc-ten'
      : errors.specs && 'danh-muc-thong-so';
    if (wrong) {
      document.getElementById(wrong)?.focus();
      return;
    }
    run(
      async () => {
        const pictures = {
          imageUrl: await send(tile, 1),
          // Chỉ nhóm lớn có khối riêng ở trang chủ, nên chỉ nhóm lớn có banner.
          bannerUrl: parentId ? null : await send(wide, COMPUTER_RATIO.MAIN),
          bannerPhoneUrl: parentId ? null : await send(phone, PHONE_RATIO),
        };
        const known = category ?? created.current;
        const body = {
          name: name.trim(),
          description: description.trim() || null,
          parentId,
          active,
          imageUrl: pictures.imageUrl,
        };
        const saved = known
          ? await updateAdminCategory(known.id, {
              ...body,
              // Giữ địa chỉ cũ dù đổi tên, để liên kết đã chia sẻ còn mở được.
              slug: known.slug,
              sortOrder: known.sortOrder,
              seoTitle: known.seoTitle,
              seoDescription: known.seoDescription,
            })
          : await createAdminCategory({
              ...body,
              // Danh mục mới đứng cuối.
              sortOrder: Math.max(0, ...all.map((item) => item.sortOrder)) + 1,
            });
        if (!category) created.current = saved;
        await saveCategoryPictures(saved.id, pictures);
        await saveCategorySpecs(saved.id, specNames);
      },
      () => router.push(LIST)
    );
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-2xl gap-7"
    >
      <h1 className={pageTitle}>
        {category
          ? `Sửa ${category.name}`
          : parentId
            ? 'Thêm nhóm con'
            : 'Thêm danh mục'}
      </h1>

      <Field id="danh-muc-ten" label="Tên danh mục" error={shown.name}>
        <input
          id="danh-muc-ten"
          type="text"
          maxLength={120}
          autoComplete="off"
          value={name}
          aria-invalid={Boolean(shown.name) || undefined}
          aria-describedby="danh-muc-ten-ghi-chu"
          onChange={(event) => setName(event.target.value)}
          className={inputBox}
        />
      </Field>

      <Field
        id="danh-muc-cha"
        label="Nằm trong nhóm"
        hint={
          hasChildren
            ? 'Danh mục này đang có nhóm con nên phải là nhóm lớn.'
            : undefined
        }
      >
        <select
          id="danh-muc-cha"
          value={parentId ?? ''}
          disabled={hasChildren}
          aria-describedby="danh-muc-cha-ghi-chu"
          onChange={(event) => setParentId(Number(event.target.value) || null)}
          className={`${inputBox} disabled:bg-[var(--color-surface-subtle)]`}
        >
          <option value="">Không, đây là nhóm lớn</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </Field>

      <section className="grid gap-3">
        <div>
          <h2 className={heading}>Ảnh danh mục</h2>
          <p className="mt-1">
            Khách thấy ảnh này trong bảng danh mục và ở trang chủ. Chưa chọn thì
            web tự lấy ảnh món mới nhất trong nhóm.
          </p>
        </div>
        <div className="max-w-60">
          <PictureSlot
            id="danh-muc-anh"
            label="Ảnh vuông"
            guide="Khung vuông 1:1, nên dùng ảnh từ 600 × 600 điểm ảnh."
            minWidth={600}
            ratio={1}
            picture={tile}
            onPick={(file) => setTile(picked(file))}
            onMove={(position) => tile && setTile({ ...tile, position })}
          />
        </div>
        {tile && (
          <button
            type="button"
            onClick={() => setTile(null)}
            className={`${outlineButton} justify-self-start`}
          >
            Bỏ ảnh này
          </button>
        )}
      </section>

      <Field
        id="danh-muc-gioi-thieu"
        label="Câu giới thiệu"
        hint={
          parentId
            ? 'Không bắt buộc.'
            : 'Không bắt buộc. Câu này hiện trên banner của nhóm ở trang chủ, viết một câu ngắn.'
        }
      >
        <textarea
          id="danh-muc-gioi-thieu"
          rows={2}
          maxLength={1000}
          value={description}
          aria-describedby="danh-muc-gioi-thieu-ghi-chu"
          onChange={(event) => setDescription(event.target.value)}
          className={`${inputBox} py-3`}
        />
      </Field>

      {!parentId && (
        <section className="grid gap-4">
          <div>
            <h2 className={heading}>Banner ở trang chủ</h2>
            <p className="mt-1">
              Không bắt buộc. Chọn ảnh có món hàng nằm bên trái, vì tên nhóm
              hiện đè lên bên phải.
            </p>
          </div>
          <PictureSlot
            id="danh-muc-banner"
            label="Ảnh trên máy tính"
            guide="Khung ngang 5:2, nên dùng ảnh từ 1200 × 480 điểm ảnh."
            minWidth={1200}
            ratio={COMPUTER_RATIO.MAIN}
            picture={wide}
            onPick={(file) => {
              const next = picked(file);
              setWide(next);
              if (!hasOwnPhone.current) setPhone({ ...next });
            }}
            onMove={(position) => wide && setWide({ ...wide, position })}
          />
          <StockPicker
            onPick={(wideFile, phoneFile) => {
              hasOwnPhone.current = true;
              setWide(picked(wideFile));
              setPhone(picked(phoneFile));
            }}
          />
          {wide && (
            <>
              <div className="max-w-xs">
                <PictureSlot
                  id="danh-muc-banner-dien-thoai"
                  label="Ảnh trên điện thoại"
                  guide="Khung 4:3, nên dùng ảnh từ 1200 × 900 điểm ảnh."
                  minWidth={1200}
                  ratio={PHONE_RATIO}
                  picture={phone}
                  onPick={(file) => {
                    hasOwnPhone.current = true;
                    setPhone(picked(file));
                  }}
                  onMove={(position) =>
                    phone && setPhone({ ...phone, position })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  hasOwnPhone.current = false;
                  setWide(null);
                  setPhone(null);
                }}
                className={`${outlineButton} justify-self-start`}
              >
                Bỏ banner này
              </button>
            </>
          )}
        </section>
      )}

      <Field
        id="danh-muc-thong-so"
        label="Thông số cần hỏi khi đăng món"
        error={shown.specs}
        hint={`Mỗi dòng một thông số, nhiều nhất ${MAX_SPECS} dòng.${parentId ? ' Để trống thì dùng của nhóm lớn.' : ''}`}
      >
        <textarea
          id="danh-muc-thong-so"
          rows={4}
          value={specs}
          placeholder={'Chất liệu\nĐường kính'}
          aria-invalid={Boolean(shown.specs) || undefined}
          aria-describedby="danh-muc-thong-so-ghi-chu"
          onChange={(event) => setSpecs(event.target.value)}
          className={`${inputBox} py-3`}
        />
      </Field>

      <div className="flex items-center justify-between gap-4">
        <p className="font-bold">Hiện trên web</p>
        <Switch checked={active} label="Hiện trên web" onChange={setActive} />
      </div>

      {category && (
        <button
          type="button"
          onClick={() => !isBusy && setIsRemoving(true)}
          className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
        >
          Xóa danh mục này
        </button>
      )}
      {isRemoving && category && (
        <ConfirmDialog
          title={`Xóa ${category.name}?`}
          confirmLabel="Xóa danh mục"
          onConfirm={() =>
            run(
              () => deleteAdminCategory(category.id),
              () => router.push(LIST)
            )
          }
          onClose={() => setIsRemoving(false)}
        >
          <p>
            Xóa rồi không lấy lại được. Chỉ muốn khách không thấy thì tắt “Hiện
            trên web”.
          </p>
        </ConfirmDialog>
      )}

      <SaveBar
        label={category ? 'Lưu thay đổi' : 'Thêm danh mục'}
        isBusy={isBusy}
        message={
          shown.name || shown.specs
            ? 'Còn chỗ chưa đúng, xem dòng chữ đỏ.'
            : message
        }
      />
    </form>
  );
}
