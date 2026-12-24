'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PictureSlot } from '@/features/admin/banners/components/picture-slot';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { Field } from '@/features/admin/goods/components/fields';
import {
  focusRing,
  inputBox,
  mainButton,
} from '@/features/admin/goods/components/styles';
import { uploadPhoto } from '@/features/admin/goods/data/goods-api';
import { preparePhoto } from '@/features/admin/goods/data/prepare-photo';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { AdminError } from '@/features/admin/request';
import { COVER_RATIO } from '@/features/articles/model/article';
import { formatStartingPrice } from '@/lib/format-currency';
import { dayName, todayDate } from '@/lib/format-date';
import {
  type Article,
  type ArticlePreview,
  createArticle,
  previewArticle,
  removeArticle,
  updateArticle,
} from '../data/article-api';
import { TagPicker } from './tag-picker';

const LIST = '/admin/articles';
const TYPING_PAUSE_MS = 600;

export function ArticleForm({ article }: { article?: Article }) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? '');
  const [body, setBody] = useState(article?.body ?? '');
  const [publishedOn, setPublishedOn] = useState(
    article?.publishedOn ?? todayDate()
  );
  const [cover, setCover] = useState<Picture | null>(
    article?.coverImageUrl
      ? { src: article.coverImageUrl, url: article.coverImageUrl, position: 50 }
      : null
  );
  // null: chưa tự chọn, cứ lấy đúng những hashtag máy tìm thấy.
  const [ownTags, setOwnTags] = useState<string[] | null>(
    article?.tags ?? null
  );
  const [preview, setPreview] = useState<ArticlePreview>({
    tags: [],
    products: [],
  });
  const [isReported, setIsReported] = useState(false);
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // State chỉ đổi ở lần vẽ sau; ref chặn ngay cả khi bấm liền mấy cái.
  const isRunning = useRef(false);
  const opened = useRef<string[]>([]);
  // Mạng rớt giữa chừng rồi bấm lại: ảnh đã lên thì không gửi lần nữa.
  const sent = useRef(new WeakMap<Picture, string>());

  useEffect(() => {
    const previews = opened.current;
    return () => previews.forEach((src) => URL.revokeObjectURL(src));
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(() => {
      previewArticle(title, body, ownTags)
        .then((found) => {
          if (isCurrent) setPreview(found);
        })
        // Gợi ý hỏng thì vẫn viết và đăng được bình thường.
        .catch(() => undefined);
    }, TYPING_PAUSE_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [title, body, ownTags]);

  const errors: Record<string, string> = {};
  if (!title.trim()) errors['bai-ten'] = 'Nhập tên bài.';
  if (!body.trim()) errors['bai-noi-dung'] = 'Viết nội dung bài.';
  if (!publishedOn) errors['bai-ngay'] = 'Chọn ngày đăng.';
  const shown = isReported ? errors : {};
  const tags = ownTags ?? preview.tags;
  const isLater = publishedOn > todayDate();

  const sendCover = async (picture: Picture): Promise<string> => {
    const url = picture.url ?? sent.current.get(picture);
    if (url) return url;
    const uploaded = await uploadPhoto(
      await preparePhoto(picture.file as File, {
        ratio: COVER_RATIO,
        position: picture.position,
      })
    );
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
    setIsReported(true);
    const first = Object.keys(errors)[0];
    if (first) {
      const field = document.getElementById(first);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center' });
      return;
    }
    run(async () => {
      const saved = {
        title: title.trim(),
        body: body.trim(),
        coverImageUrl: cover ? await sendCover(cover) : null,
        // Vừa gõ xong bấm đăng ngay thì gợi ý còn cũ, nên hỏi lại một lần.
        tags: ownTags ?? (await previewArticle(title, body, null)).tags,
        publishedOn,
      };
      return article ? updateArticle(article.id, saved) : createArticle(saved);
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
      <Field id="bai-ten" label="Tên bài" error={shown['bai-ten']}>
        <input
          id="bai-ten"
          type="text"
          maxLength={150}
          autoComplete="off"
          value={title}
          aria-invalid={'bai-ten' in shown || undefined}
          onChange={(event) => setTitle(event.target.value)}
          className={inputBox}
        />
      </Field>

      <Field
        id="bai-noi-dung"
        label="Nội dung"
        hint="Xuống dòng hai lần để sang đoạn mới."
        error={shown['bai-noi-dung']}
      >
        <textarea
          id="bai-noi-dung"
          rows={10}
          maxLength={20000}
          value={body}
          aria-invalid={'bai-noi-dung' in shown || undefined}
          aria-describedby="bai-noi-dung-ghi-chu"
          onChange={(event) => setBody(event.target.value)}
          className={`${inputBox} py-3 leading-relaxed`}
        />
      </Field>

      <TagPicker found={preview.tags} chosen={tags} onChange={setOwnTags} />

      <section aria-labelledby="bai-mon">
        <h2 id="bai-mon" className="font-bold">
          Món hiện dưới bài
        </h2>
        {preview.products.length === 0 ? (
          <p className="mt-1">Chưa thấy món nào khớp với bài.</p>
        ) : (
          <>
            <p className="mt-1">
              Máy tự chọn theo chữ trong bài và hashtag đang bật.
            </p>
            <ul className="mt-2">
              {preview.products.map((product) => (
                <li
                  key={product.id}
                  className="flex min-h-11 items-center justify-between gap-4 border-b-2 border-[var(--color-brand-soft)] py-2"
                >
                  <span className="min-w-0 break-words font-medium">
                    {product.name}
                  </span>
                  <span className="shrink-0">
                    {product.inStock
                      ? formatStartingPrice(product.priceRange)
                      : 'Hết hàng'}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div>
        <PictureSlot
          id="bai-anh"
          label="Ảnh đầu bài (không bắt buộc)"
          ratio={COVER_RATIO}
          picture={cover}
          onPick={(file) => {
            const src = URL.createObjectURL(file);
            opened.current.push(src);
            setCover({ src, file, position: 50 });
          }}
          onMove={(position) => cover && setCover({ ...cover, position })}
        />
        {cover && (
          <button
            type="button"
            onClick={() => setCover(null)}
            className={`min-h-11 rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
          >
            Bỏ ảnh
          </button>
        )}
      </div>

      <Field
        id="bai-ngay"
        label="Ngày đăng"
        hint={
          isLater
            ? `Khách đọc được từ ${dayName(publishedOn)}.`
            : 'Chọn ngày sau hôm nay để hẹn đăng.'
        }
        error={shown['bai-ngay']}
      >
        <input
          id="bai-ngay"
          type="date"
          value={publishedOn}
          aria-invalid={'bai-ngay' in shown || undefined}
          aria-describedby="bai-ngay-ghi-chu"
          onChange={(event) => setPublishedOn(event.target.value)}
          className={`${inputBox} sm:max-w-xs`}
        />
      </Field>

      {article && (
        <button
          type="button"
          onClick={() => !isBusy && setIsRemoving(true)}
          className={`min-h-11 justify-self-start rounded-[var(--radius-control)] font-medium text-[var(--color-price)] underline ${focusRing}`}
        >
          Xóa bài này
        </button>
      )}
      {isRemoving && article && (
        <ConfirmDialog
          title="Xóa bài này?"
          confirmLabel="Xóa bài"
          onConfirm={() => run(() => removeArticle(article.id))}
          onClose={() => setIsRemoving(false)}
        >
          <p>Bài mất hẳn. Ai bấm vào liên kết đã chia sẻ sẽ không thấy bài.</p>
        </ConfirmDialog>
      )}

      <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
        <div className="max-w-[46rem] px-4 py-2.5 lg:px-8">
          <p
            role="alert"
            className="mb-2.5 rounded-[var(--radius-control)] bg-[var(--color-accent-warm)] px-3.5 py-2 font-medium empty:hidden"
          >
            {Object.keys(shown).length > 0
              ? 'Còn chỗ chưa điền, xem dòng chữ đỏ.'
              : message}
          </p>
          <button
            type="submit"
            aria-disabled={isBusy}
            className={`${mainButton} w-full`}
          >
            {isBusy
              ? 'Đang lưu…'
              : article
                ? 'Lưu thay đổi'
                : isLater
                  ? 'Hẹn đăng bài'
                  : 'Đăng bài'}
          </button>
        </div>
      </div>
    </form>
  );
}
