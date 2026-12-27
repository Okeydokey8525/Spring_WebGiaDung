import { useEffect, useRef, useState } from 'react';
import { AdminError } from './request';

export interface Page<T> {
  items: T[];
  total: number;
}

/**
 * Danh sách tải từng trang, bấm "Xem thêm" thì nối vào dưới. `load` phải giữ nguyên giữa các lần vẽ; đổi `load`
 * (đổi mục lọc, đổi chữ tìm) thì tải lại từ đầu.
 */
export function usePagedList<T>(
  load: (page: number) => Promise<Page<T>>,
  keyOf: (item: T) => string | number
) {
  const [list, setList] = useState<Page<T> | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const newest = useRef(load);
  const nextPage = useRef(1);

  const showError = (cause: unknown) =>
    setError(cause instanceof AdminError ? cause.message : 'Chưa tải được.');

  useEffect(() => {
    let isCurrent = true;
    newest.current = load;
    load(0)
      .then((first) => {
        if (!isCurrent) return;
        nextPage.current = 1;
        setList(first);
        setError('');
      })
      .catch((cause) => isCurrent && showError(cause));
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const showMore = async () => {
    if (!list || isLoading) return;
    setIsLoading(true);
    try {
      const more = await load(nextPage.current);
      if (newest.current === load) {
        nextPage.current += 1;
        const shown = new Set(list.items.map(keyOf));
        setList({
          total: more.total,
          items: [
            ...list.items,
            ...more.items.filter((item) => !shown.has(keyOf(item))),
          ],
        });
        setError('');
      }
    } catch (cause) {
      if (newest.current === load) showError(cause);
    }
    setIsLoading(false);
  };

  return {
    list,
    error,
    isLoading,
    showMore,
    reload: () => setAttempt((current) => current + 1),
    /** Sửa một dòng ngay trên màn hình, khỏi tải lại cả danh sách. */
    replace: (changed: T) =>
      setList(
        (before) =>
          before && {
            ...before,
            items: before.items.map((item) =>
              keyOf(item) === keyOf(changed) ? changed : item
            ),
          }
      ),
  };
}
