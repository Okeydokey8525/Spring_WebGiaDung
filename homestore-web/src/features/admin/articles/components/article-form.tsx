'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoodsFinder } from '@/features/admin/banners/components/goods-finder';
import { fetchGoodsById } from '@/features/admin/goods/data/goods-api';
import { ArticleText } from '@/features/articles/components/article-text';
import { PictureSlot } from '@/features/admin/banners/components/picture-slot';
import type { Picture } from '@/features/admin/banners/model/banner-draft';
import { Field } from '@/features/admin/goods/components/fields';
import {
  focusRing,
  inputBox,
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { AdminError } from '@/features/admin/request';
import {
  type ArticleTopic,
  COVER_RATIO,
} from '@/features/articles/model/article';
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
import { textOf, toDraft } from '../model/body-draft';
import { useBodyPictures } from '../use-body-pictures';
import { BodyEditor } from './body-editor';
import { TagPicker } from './tag-picker';
import { TopicPicker } from './topic-picker';

const LIST = '/admin/articles';
const BODY_ID = 'bai-noi-dung';
const TYPING_PAUSE_MS = 600;

export function ArticleForm({ article }: { article?: Article }) {
  const router = useRouter();
  const [title, setTitle] = useState(article?.title ?? '');
  const [draft, setDraft] = useState(() => toDraft(article?.body ?? ''));
  // Null: chưa tự chọn, cứ theo máy.
  const [ownTopic, setOwnTopic] = useState<ArticleTopic | null>(
    article?.topic ?? null
  );
  const [publishedOn, setPublishedOn] = useState(
    article?.publishedOn ?? todayDate()
  );
  const [hidden, setHidden] = useState(article?.hidden ?? false);
  const [cover, setCover] = useState<Picture | null>(
    article?.coverImageUrl
      ? { src: article.coverImageUrl, url: article.coverImageUrl, position: 50 }
      : null
  );
  // null: chưa tự chọn, cứ lấy đúng những hashtag máy tìm thấy.
  const [ownTags, setOwnTags] = useState<string[] | null>(
    article?.tags ?? null
  );
  const [preview, setPreview] = useState<ArticlePreview | null>(null);
  const [linked, setLinked] = useState(article?.productIds ?? null);
  const [names, setNames] = useState<Record<number, string>>({});
  const [showDraft, setShowDraft] = useState(false);
  const [isReported, setIsReported] = useState(false);
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  // State chỉ đổi ở lần vẽ sau; ref chặn ngay cả khi bấm liền mấy cái.
  const isRunning = useRef(false);
  const { openPicture, send, sendBody } = useBodyPictures();

  const text = textOf(draft);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(() => {
      previewArticle(title, text, ownTags)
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
  }, [title, text, ownTags]);

  useEffect(() => {
    let active = true;
    const ids = article?.productIds ?? [];
    Promise.all(ids.map((id) => fetchGoodsById(id).then((goods) => [id, goods.name] as const)
      .catch(() => [id, 'Món #' + id] as const)))
      .then((entries) => { if (active) setNames((current) => ({ ...Object.fromEntries(entries), ...current })); });
    return () => { active = false; };
  }, [article]);

  const errors: Record<string, string> = {};
  if (!title.trim()) errors['bai-ten'] = 'Nhập tên bài.';
  if (!text) errors[BODY_ID] = 'Viết nội dung bài.';
  if (!publishedOn) errors['bai-ngay'] = 'Chọn ngày đăng.';
  const shown = isReported ? errors : {};
  const found = preview?.tags ?? [];
  const products = preview?.products ?? [];
  const isLater = publishedOn > todayDate();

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
        body: await sendBody(draft),
        topic: ownTopic,
        coverImageUrl: cover ? await send(cover, COVER_RATIO) : null,
        // Vừa gõ xong bấm đăng ngay thì gợi ý còn cũ, nên hỏi lại một lần.
        tags: ownTags ?? (await previewArticle(title, text, null)).tags,
        publishedOn,
        productIds: linked,
        hidden,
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

      <BodyEditor
        id={BODY_ID}
        label="Nội dung"
        draft={draft}
        error={shown[BODY_ID]}
        onChange={setDraft}
        openPicture={openPicture}
      />

      <TopicPicker
        chosen={ownTopic ?? preview?.topic ?? null}
        onChange={setOwnTopic}
      />

      <TagPicker
        found={found}
        chosen={ownTags ?? found}
        onChange={setOwnTags}
      />

      <section aria-labelledby="bai-mon">
        <h2 id="bai-mon" className="font-bold">
          Món hiện dưới bài
        </h2>
        <div className="my-2 flex flex-wrap gap-2">
          <button type="button" className={outlineButton} aria-pressed={linked === null}
            onClick={() => setLinked(null)}>Gợi ý tự động</button>
          <button type="button" className={outlineButton} aria-pressed={linked !== null}
            onClick={() => setLinked((current) => current ?? products.slice(0, 8).map(({ id }) => id))}>Tự chọn món</button>
        </div>
        {linked !== null ? <>
          <ul className="mb-2 divide-y divide-[var(--color-border)]">
            {linked.map((id) => <li key={id} className="flex items-center justify-between gap-2 py-1">
              <span>{names[id] ?? products.find((product) => product.id === id)?.name ?? 'Món #' + id}</span>
              <button type="button" className={outlineButton} onClick={() => setLinked(linked.filter((item) => item !== id))}>
                Bỏ món
              </button>
            </li>)}
          </ul>
          {linked.length < 8 && <GoodsFinder id="bai-tim-mon" chosen={null} invalid={false} taken={new Set(linked)} onChoose={(goods) => {
            if (!goods) return;
            setNames((current) => ({ ...current, [goods.id]: goods.name }));
            setLinked((current) => current && !current.includes(goods.id) && current.length < 8 ? [...current, goods.id] : current);
          }} />}
        </> : products.length === 0 ? (
          <p className="mt-1">Chưa thấy món nào khớp với bài.</p>
        ) : (
          <>
            <p className="mt-1">
              Máy tự chọn theo chữ trong bài và hashtag đang bật.
            </p>
            <ul className="mt-2">
              {products.map((product) => (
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
          onPick={(file) => setCover(openPicture(file))}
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

      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input type="checkbox" className="size-5 accent-[var(--color-brand)]"
          checked={hidden} onChange={(event) => setHidden(event.target.checked)} />
        Ẩn bài khỏi trang khách
      </label>

      <section aria-label="Xem trước bài">
        <button type="button" className={outlineButton} aria-expanded={showDraft} onClick={() => setShowDraft(!showDraft)}>
          {showDraft ? 'Ẩn xem trước' : 'Xem trước bài'}
        </button>
        {showDraft && <article className="mt-3 grid gap-3 rounded-xl border border-[var(--color-border)] p-4">
          <h2 className="break-words text-3xl font-bold">{title || 'Tên bài'}</h2>
          <p>{publishedOn}{(ownTags ?? found).map((tag) => ' · #' + tag).join('')}</p>
          {cover && <PicturePreview src={cover.src} caption="" />}
          {draft.map((part) => 'text' in part ? <ArticleText key={part.key} body={part.text} />
            : <PicturePreview key={part.key} src={part.picture.src} caption={part.caption} />)}
          {(linked?.length ?? products.length) > 0 && <p><strong>Món trong bài:</strong>{' '}
            {(linked ?? products.map(({ id }) => id)).map((id) =>
              names[id] ?? products.find((item) => item.id === id)?.name ?? 'Món #' + id).join(', ')}
          </p>}
        </article>}
      </section>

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
              : article || hidden
                ? (article ? 'Lưu thay đổi' : 'Lưu bài ẩn')
                : isLater
                  ? 'Hẹn đăng bài'
                  : 'Đăng bài'}
          </button>
        </div>
      </div>
    </form>
  );
}

function PicturePreview({ src, caption }: { src: string; caption: string }) {
  return <figure>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={caption} className="max-h-[32rem] w-full rounded-lg object-contain" />
    {caption && <figcaption>{caption}</figcaption>}
  </figure>;
}
