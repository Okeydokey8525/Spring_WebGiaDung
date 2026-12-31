'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useAdminUser } from '@/components/admin/admin-user';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import {
  focusRing,
  inputBox,
  mainButton,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import { cn } from '@/lib/utils/cn';
import {
  fetchHomeSettings,
  fetchHomeDraft,
  fetchHomeVersions,
  fetchHomeVersion,
  saveHomeDraft,
  type HomeLayout,
  type HomeVersion,
  type GroupMode,
  type HomeGroup,
  type HomeSettings,
  saveHomeSettings,
  type SectionKey,
  type SectionSetting,
} from '../data/home-api';

const sectionWords: Record<SectionKey, { name: string; hint: string }> = {
  QUICK_CATEGORIES: {
    name: 'Ô danh mục nhanh',
    hint: 'Hai dòng ô nhỏ có ảnh. Web tự chọn loại có nhiều món.',
  },
  DISCOUNTS: {
    name: 'Đợt giảm giá',
    hint: 'Tự ẩn khi không có món nào đang giảm.',
  },
  BEST_SELLERS: {
    name: 'Bán chạy',
    hint: 'Tự ẩn cho tới khi đủ số món được đặt, chỉnh ở cuối trang này.',
  },
  NEEDS: {
    name: 'Hôm nay nhà mình cần gì, hàng mới về',
    hint: 'Các nhóm chưa có khối riêng, bên cạnh là món mới đăng.',
  },
  GROUPS: {
    name: 'Các khối nhóm hàng',
    hint: 'Nhiều nhất 6 khối, xếp ở phần dưới.',
  },
  VIEWED: {
    name: 'Món khách vừa xem',
    hint: 'Chỉ khách đã từng xem hàng mới thấy.',
  },
  NEWS: { name: 'Tin tức', hint: 'Ba bài mới nhất.' },
};

const modes: { key: GroupMode; label: string }[] = [
  { key: 'AUTO', label: 'Web tự xếp' },
  { key: 'PINNED', label: 'Ghim lên đầu' },
  { key: 'HIDDEN', label: 'Không làm khối' },
];

const MAX_BLOCKS = 6;
const minimums = [3, 4, 5, 6, 7, 8, 9, 10];

const heading =
  'font-editorial text-[27px] font-extrabold leading-tight text-[var(--color-brand)]';
const row =
  'flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b-2 border-[var(--color-brand-soft)] py-3';

function swap<T>(items: T[], index: number, step: 1 | -1): T[] {
  const moved = [...items];
  [moved[index], moved[index + step]] = [moved[index + step], moved[index]];
  return moved;
}

const inOrder = (groups: HomeGroup[]) =>
  (['PINNED', 'AUTO', 'HIDDEN'] as const).flatMap((mode) =>
    groups.filter((group) => group.mode === mode)
  );

/** Cùng cách chọn khối với HomeService ở máy chủ, để chủ shop thấy kết quả ngay lúc sửa. */
function groupsWithBlock(groups: HomeGroup[]): Set<number> {
  return new Set(
    groups
      .filter(
        ({ mode, productCount }) =>
          (mode === 'PINNED' && productCount > 0) ||
          (mode === 'AUTO' && productCount >= 3)
      )
      .slice(0, MAX_BLOCKS)
      .map(({ categoryId }) => categoryId)
  );
}

export function HomeEditor() {
  return (
    <LoadGate load={fetchHomeSettings}>
      {(settings) => <HomeForm settings={settings} />}
    </LoadGate>
  );
}

function HomeForm({ settings }: { settings: HomeSettings }) {
  const user = useAdminUser();
  const draftKey = `homestore_home_draft_${user.id}`;
  const [saved, setSaved] = useState(settings);
  const [draft, setDraft] = useState(settings);
  const [message, setMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [dragged, setDragged] = useState<SectionKey | null>(null);
  const [versions, setVersions] = useState<HomeVersion[] | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const isRunning = useRef(false);

  const change = (part: Partial<HomeSettings>) => {
    if (isRunning.current) return;
    setMessage(null);
    setDraft((before) => ({ ...before, ...part }));
  };

  const settingsOf = (state: HomeSettings) => ({
    sections: state.sections,
    pinnedCategoryIds: state.groups.filter(({ mode }) => mode === 'PINNED').map(({ categoryId }) => categoryId),
    hiddenCategoryIds: state.groups.filter(({ mode }) => mode === 'HIDDEN').map(({ categoryId }) => categoryId),
    bestSellerMinimum: state.bestSellerMinimum,
  });
  const matchesSaved = (first: HomeSettings, second: HomeSettings) =>
    JSON.stringify(settingsOf(first)) === JSON.stringify(settingsOf(second));

  const loadLayout = (next: HomeLayout, message: string) => {
    const groups = saved.groups.map((group): HomeGroup => ({
      ...group,
      mode: next.pinnedCategoryIds.includes(group.categoryId)
        ? 'PINNED'
        : next.hiddenCategoryIds.includes(group.categoryId) ? 'HIDDEN' : 'AUTO',
    }));
    const pins = next.pinnedCategoryIds.flatMap((id) => groups.filter(({ categoryId }) => categoryId === id));
    setDraft({
      ...saved,
      sections: next.sections,
      groups: inOrder([...pins, ...groups.filter(({ mode }) => mode !== 'PINNED')]),
      bestSellerMinimum: next.bestSellerMinimum,
    });
    setMessage({ text: message, isError: false });
  };

  const draftAction = async (work: () => Promise<void>) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    try {
      await work();
    } catch (cause) {
      setMessage({ text: cause instanceof AdminError ? cause.message : 'Chưa tải hoặc lưu được bố cục.', isError: true });
    } finally {
      setIsBusy(false);
      isRunning.current = false;
    }
  };

  const saveDraft = () => draftAction(async () => {
    await saveHomeDraft(settingsOf(draft));
    try { localStorage.removeItem(draftKey); } catch {}
    setMessage({ text: 'Đã lưu nháp theo tài khoản. Có thể mở trên thiết bị khác.', isError: false });
  });

  const openDraft = () => draftAction(async () => {
    const stored = await fetchHomeDraft();
    const raw = stored.layout ? null : localStorage.getItem(draftKey);
    const legacy = raw ? (JSON.parse(raw) as { draft: HomeLayout }).draft : null;
    const next = stored.layout ?? legacy;
    if (!next) {
      setMessage({ text: 'Anh/chị chưa lưu bản nháp.', isError: false });
      return;
    }
    loadLayout(next, 'Đã mở bản nháp. Bấm áp dụng khi muốn đưa lên trang chủ.');
  });

  const showVersions = () => draftAction(async () => {
    setVersions(await fetchHomeVersions());
  });

  const openVersion = (id: number) => draftAction(async () => {
    const { layout } = await fetchHomeVersion(id);
    loadLayout(layout, 'Đã nạp bố cục cũ vào trình sửa. Xem trước rồi bấm áp dụng để khôi phục.');
  });

  const placeSection = (key: SectionKey, before?: SectionKey) => {
    if (key === before) return;
    const sections = draft.sections.filter((section) => section.key !== key);
    const index = before ? sections.findIndex((section) => section.key === before) : sections.length;
    change({ sections: sections.toSpliced(index, 0, { key, shown: true }) });
  };

  const hideSection = (key: SectionKey) => {
    change({ sections: draft.sections.map((section) =>
      section.key === key ? { ...section, shown: false } : section
    ) });
  };
  const dropSection = (event: React.DragEvent, position: (key: SectionKey) => void) => {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    position(dragged);
    setDragged(null);
  };
  const dragSection = (event: React.DragEvent, key: SectionKey) => {
    event.dataTransfer.setData('text/plain', key);
    event.dataTransfer.effectAllowed = 'move';
    setDragged(key);
  };
  const moveSection = (visible: SectionSetting[], index: number, step: 1 | -1) => {
    const reordered = swap(visible, index, step);
    change({ sections: [...reordered, ...draft.sections.filter(({ shown }) => !shown)] });
  };

  const pinned = draft.groups.filter(({ mode }) => mode === 'PINNED');
  const withBlock = groupsWithBlock(draft.groups);
  const showsGroups = draft.sections.some(
    ({ key, shown }) => key === 'GROUPS' && shown
  );

  const setMode = (categoryId: number, mode: GroupMode) => {
    if (mode === 'PINNED' && pinned.length >= MAX_BLOCKS) {
      setMessage({
        text: `Đã ghim đủ ${MAX_BLOCKS} nhóm. Bỏ ghim một nhóm rồi ghim nhóm này.`,
        isError: true,
      });
      return;
    }
    // Bỏ ghim thì nhóm về đúng chỗ web đã xếp ở lần tải gần nhất.
    const places = saved.groups.map((group) => group.categoryId);
    const others = draft.groups.filter(
      (group) => group.categoryId !== categoryId
    );
    const group = draft.groups.find((own) => own.categoryId === categoryId);
    if (!group) return;
    const before =
      mode === 'AUTO'
        ? others.findIndex(
            (other) =>
              other.mode === 'AUTO' &&
              places.indexOf(other.categoryId) > places.indexOf(categoryId)
          )
        : -1;
    change({
      groups: inOrder(
        others.toSpliced(before < 0 ? others.length : before, 0, {
          ...group,
          mode,
        })
      ),
    });
  };

  const save = async () => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setMessage(null);
    try {
      if (!matchesSaved(await fetchHomeSettings(), saved)) {
        setMessage({ text: 'Trang chủ đã được sửa ở nơi khác. Hãy tải lại trước khi áp dụng.', isError: true });
        return;
      }
      const stored = await saveHomeSettings(settingsOf(draft));
      setSaved(stored);
      setDraft(stored);
      setVersions(null);
      try { localStorage.removeItem(draftKey); } catch {}
      setMessage({
        text: 'Đã lưu. Khách mở trang chủ là thấy ngay.',
        isError: false,
      });
    } catch (cause) {
      setMessage({
        text:
          cause instanceof AdminError
            ? cause.message
            : 'Chưa lưu được. Bấm lại giúp shop.',
        isError: true,
      });
    } finally {
      isRunning.current = false;
      setIsBusy(false);
    }
  };

  const minimum = draft.bestSellerMinimum;
  const visible = draft.sections.filter(({ shown }) => shown);
  const library = draft.sections.filter(({ shown }) => !shown);
  const openPreview = () => {
    const params = new URLSearchParams({
      sections: visible.map(({ key }) => key).join(','),
      groups: [...withBlock].join(','),
    });
    setPreviewUrl(`/home-preview?${params}`);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-6xl gap-10"
    >
      <section>
        <h2 className={heading}>Các phần từ trên xuống</h2>
        <p className="mt-1">
          Banner luôn đứng đầu trang. Sửa ở{' '}
          <Link
            href="/admin/banners"
            className={`rounded-sm font-medium underline ${focusRing}`}
          >
            trang Banner
          </Link>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={outlineButton} disabled={isBusy} onClick={saveDraft}>Lưu nháp</button>
          <button type="button" className={outlineButton} disabled={isBusy} onClick={openDraft}>Mở bản nháp</button>
          <button type="button" className={outlineButton} onClick={openPreview}>Xem trước trang chủ</button>
          <button type="button" className={outlineButton} onClick={showVersions} disabled={isBusy}>Bố cục đã áp dụng</button>
        </div>
        {versions && <div className="mt-4 grid gap-2">
          {versions.length === 0 && <p>Chưa có bố cục cũ kể từ khi bật lịch sử.</p>}
          {versions.map(({ id, savedAt }) => <button type="button" key={id} disabled={isBusy} className={outlineButton}
            onClick={() => openVersion(id)}>Mở bản đến {new Date(savedAt).toLocaleString('vi-VN')}</button>)}
        </div>}
        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <ol
            aria-label="Các khối trên trang chủ"
            className="min-h-24 rounded-xl border-2 border-[var(--color-border)] px-3"
            onDragOver={(event) => { if (dragged) event.preventDefault(); }}
            onDrop={(event) => dropSection(event, placeSection)}
          >
          {visible.map((section, index) => {
            const { name, hint } = sectionWords[section.key];
            return (
              <li
                key={section.key}
                className={`${row} cursor-grab last:border-b-0`}
                draggable={!isBusy}
                onDragStart={(event) => dragSection(event, section.key)}
                onDragEnd={() => setDragged(null)}
                onDrop={(event) => dropSection(event, (key) => placeSection(key, section.key))}
              >
                <span
                  className="min-w-0 flex-[1_1_15rem]"
                >
                  <span className="block text-lg font-bold leading-snug">
                    {name}
                  </span>
                  <span className="block text-[15px]">{hint}</span>
                </span>
                <button type="button" className={outlineButton} onClick={() => hideSection(section.key)}>
                  Gỡ khối
                </button>
                <MoveButtons
                  name={name}
                  isFirst={index === 0}
                  isLast={index === visible.length - 1}
                  onMove={(step) => moveSection(visible, index, step)}
                />
              </li>
            );
          })}
          </ol>
          <aside
            aria-label="Kho khối"
            className="min-h-24 rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] p-3"
            onDragOver={(event) => { if (dragged) event.preventDefault(); }}
            onDrop={(event) => dropSection(event, hideSection)}
          >
            <h3 className="text-lg font-bold">Kho khối</h3>
            <p className="text-sm">Kéo khối vào đây để gỡ khỏi trang chủ.</p>
            {library.map(({ key }) => (
              <button
                type="button"
                key={key}
                draggable={!isBusy}
                onDragStart={(event) => dragSection(event, key)}
                onDragEnd={() => setDragged(null)}
                onClick={() => placeSection(key)}
                className={`${outlineButton} mt-2 w-full cursor-grab justify-start`}
              >
                Thêm {sectionWords[key].name}
              </button>
            ))}
            <p className="mt-3 text-sm text-[var(--color-muted)]">Hàng cũ · Đang ẩn</p>
          </aside>
        </div>
        {previewUrl && (
          <div className="mt-4">
            <button type="button" className={outlineButton} onClick={() => setPreviewUrl(null)}>Đóng xem trước</button>
            <iframe
              title="Xem trước trang chủ"
              src={previewUrl}
              sandbox="allow-same-origin allow-scripts"
              className="mt-2 h-[65vh] w-full rounded-xl border-2 border-[var(--color-border)]"
            />
          </div>
        )}
      </section>

      <section>
        <h2 className={heading}>Khối nhóm hàng</h2>
        <p className="mt-1">
          Web tự đưa nhóm được mua và xem nhiều trong 30 ngày lên trước, mua
          tính nặng hơn xem, ngày gần tính nặng hơn ngày xa. Nhóm cần từ 3 món
          mới có khối. Muốn nhóm nào luôn đứng đầu thì ghim.
        </p>
        {!showsGroups && (
          <p className="mt-2 font-bold text-[var(--color-price)]">
            Phần này đang tắt ở danh sách trên, khách chưa thấy khối nào.
          </p>
        )}
        <ol className="mt-2">
          {draft.groups.map((group, index) => (
            <li key={group.categoryId} className={row}>
              <span className="min-w-0 flex-[1_1_15rem]">
                <span className="block text-lg font-bold leading-snug">
                  {group.name}
                </span>
                <span className="block text-[15px]">
                  {group.productCount} món. 30 ngày qua mua {group.bought} lần,
                  xem {group.viewed} lượt.
                </span>
                <span
                  className={cn(
                    'block text-[15px] font-bold',
                    withBlock.has(group.categoryId)
                      ? 'text-[var(--color-brand)]'
                      : 'text-[var(--color-muted)]'
                  )}
                >
                  {withBlock.has(group.categoryId)
                    ? `Khối thứ ${[...withBlock].indexOf(group.categoryId) + 1}`
                    : 'Nằm ở ô "Hôm nay nhà mình cần gì"'}
                </span>
              </span>
              <select
                aria-label={`Cách xếp nhóm ${group.name}`}
                value={group.mode}
                onChange={(event) =>
                  setMode(group.categoryId, event.target.value as GroupMode)
                }
                className={`${inputBox} w-auto! min-w-48`}
              >
                {modes.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              {group.mode === 'PINNED' && (
                <MoveButtons
                  name={group.name}
                  isFirst={index === 0}
                  isLast={index === pinned.length - 1}
                  onMove={(step) =>
                    change({ groups: swap(draft.groups, index, step) })
                  }
                />
              )}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className={heading}>Khi nào hiện hàng bán chạy</h2>
        <label
          htmlFor="ban-chay-tu"
          className="mt-3 flex flex-wrap items-center gap-3 text-[17px]"
        >
          Hiện khi có từ
          <select
            id="ban-chay-tu"
            value={minimum}
            onChange={(event) =>
              change({ bestSellerMinimum: Number(event.target.value) })
            }
            className={`${inputBox} w-auto! min-w-24`}
          >
            {minimums.map((number) => (
              <option key={number}>{number}</option>
            ))}
          </select>
          món khác nhau được đặt
        </label>
        <p className="mt-2 text-[15px]">
          Chỉ tính đơn shop đã nhận, món còn hàng. Đơn chờ gọi và đơn hủy không
          tính.
        </p>
        <ul className="mt-2 grid gap-1 text-[17px]">
          <li>
            Hôm nay: {draft.goodsSoldToday ?? 0} món được đặt,{' '}
            <strong>
              {(draft.goodsSoldToday ?? 0) >= minimum ? 'đủ để hiện' : 'chưa hiện'}
            </strong>
          </li>
          <li>
            7 ngày qua: {draft.goodsSoldThisWeek} món được đặt,{' '}
            <strong>
              {draft.goodsSoldThisWeek >= minimum ? 'đủ để hiện' : 'chưa hiện'}
            </strong>
          </li>
          <li>
            30 ngày qua: {draft.goodsSoldThisMonth} món được đặt,{' '}
            <strong>
              {draft.goodsSoldThisMonth >= minimum ? 'đủ để hiện' : 'chưa hiện'}
            </strong>
          </li>
        </ul>
      </section>

      <div className="thanh-mua fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--color-brand-soft)] bg-white pb-[env(safe-area-inset-bottom)] lg:left-[17rem]">
        <div className="max-w-[50rem] px-4 py-2.5 lg:px-8">
          <p
            role={message?.isError ? 'alert' : 'status'}
            className={cn(
              'mb-2.5 rounded-[var(--radius-control)] px-3.5 py-2 font-medium empty:hidden',
              message?.isError
                ? 'bg-[var(--color-accent-warm)]'
                : 'bg-[var(--color-brand-soft)]'
            )}
          >
            {message?.text}
          </p>
          <button
            type="submit"
            aria-disabled={isBusy}
            className={`${mainButton} w-full`}
          >
            {isBusy ? 'Đang áp dụng…' : 'Áp dụng lên trang chủ'}
          </button>
        </div>
      </div>
    </form>
  );
}

function MoveButtons({
  name,
  isFirst,
  isLast,
  onMove,
}: {
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (step: 1 | -1) => void;
}) {
  return (
    <span className="flex gap-2">
      {(
        [
          { step: -1, word: 'lên', path: 'm6 15 6-6 6 6', isEnd: isFirst },
          { step: 1, word: 'xuống', path: 'm6 9 6 6 6-6', isEnd: isLast },
        ] as const
      ).map(({ step, word, path, isEnd }) => (
        <button
          key={word}
          type="button"
          aria-label={`Đưa ${name} ${word}`}
          // Vẫn giữ focus khi tới đầu hoặc cuối danh sách, nên không dùng `disabled`.
          aria-disabled={isEnd}
          onClick={() => !isEnd && onMove(step)}
          className={`grid h-12 w-12 place-items-center rounded-[var(--radius-control)] border-2 border-[var(--color-brand)] text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] aria-disabled:border-[var(--color-border)] aria-disabled:text-[var(--color-border-strong)] ${focusRing}`}
        >
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={path} />
          </svg>
        </button>
      ))}
    </span>
  );
}
