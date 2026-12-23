'use client';

import React, { useEffect, useState } from 'react';
import { AdminError } from '@/features/admin/request';
import { errorBox, outlineButton } from './styles';

type State<T> = { data: T } | { error: string } | null;

/** Tải dữ liệu rồi mới hiện nội dung; hỏng thì nói rõ và cho tải lại. `load` phải giữ nguyên giữa các lần vẽ. */
export function LoadGate<T>({
  load,
  children,
}: {
  load: () => Promise<T>;
  children: (data: T) => React.ReactNode;
}) {
  const [state, setState] = useState<State<T>>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((data) => isCurrent && setState({ data }))
      .catch(
        (cause) =>
          isCurrent &&
          setState({
            error:
              cause instanceof AdminError ? cause.message : 'Chưa tải được.',
          })
      );
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  if (!state)
    return (
      <p role="status" className="py-8 text-[var(--color-muted)]">
        Đang tải…
      </p>
    );
  if ('error' in state)
    return (
      <div role="alert" className={`${errorBox} max-w-2xl`}>
        <p>{state.error}</p>
        <button
          type="button"
          onClick={() => {
            setState(null);
            setAttempt((current) => current + 1);
          }}
          className={`${outlineButton} mt-3 bg-white`}
        >
          Tải lại
        </button>
      </div>
    );
  return children(state.data);
}
