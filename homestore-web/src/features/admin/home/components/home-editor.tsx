'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import {
  focusRing,
  inputBox,
  mainButton,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import { cn } from '@/lib/utils/cn';
import {
  fetchHomeSettings,
  type GroupMode,
  type HomeGroup,
  type HomeSettings,
  saveHomeSettings,
  type SectionKey,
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
  const [saved, setSaved] = useState(settings);
  const [draft, setDraft] = useState(settings);
  const [message, setMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const isRunning = useRef(false);

  const change = (part: Partial<HomeSettings>) => {
    setMessage(null);
    setDraft((before) => ({ ...before, ...part }));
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
      const idsOf = (mode: GroupMode) =>
        draft.groups
          .filter((group) => group.mode === mode)
          .map(({ categoryId }) => categoryId);
      const stored = await saveHomeSettings({
        sections: draft.sections,
        pinnedCategoryIds: idsOf('PINNED'),
        hiddenCategoryIds: idsOf('HIDDEN'),
        bestSellerMinimum: draft.bestSellerMinimum,
      });
      setSaved(stored);
      setDraft(stored);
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

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-3xl gap-10"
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
        <ol className="mt-2">
          {draft.sections.map((section, index) => {
            const { name, hint } = sectionWords[section.key];
            return (
              <li key={section.key} className={row}>
                <span
                  className={cn(
                    'min-w-0 flex-[1_1_15rem]',
                    !section.shown && 'text-[var(--color-muted)]'
                  )}
                >
                  <span className="block text-lg font-bold leading-snug">
                    {name}
                  </span>
                  <span className="block text-[15px]">{hint}</span>
                </span>
                <label className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 font-medium">
                  <input
                    type="checkbox"
                    checked={section.shown}
                    aria-label={`Hiện phần ${name}`}
                    onChange={(event) =>
                      change({
                        sections: draft.sections.map((other) =>
                          other === section
                            ? { ...section, shown: event.target.checked }
                            : other
                        ),
                      })
                    }
                    className={`h-6 w-6 accent-[var(--color-brand)] ${focusRing}`}
                  />
                  Hiện
                </label>
                <MoveButtons
                  name={name}
                  isFirst={index === 0}
                  isLast={index === draft.sections.length - 1}
                  onMove={(step) =>
                    change({ sections: swap(draft.sections, index, step) })
                  }
                />
              </li>
            );
          })}
        </ol>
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
            {isBusy ? 'Đang lưu…' : 'Lưu trang chủ'}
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
