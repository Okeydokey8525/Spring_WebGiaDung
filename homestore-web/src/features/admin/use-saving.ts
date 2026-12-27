import { useRef, useState } from 'react';
import { AdminError } from './request';

/** Chạy một việc lưu tại một thời điểm, bấm liền mấy cái cũng chỉ gửi một lần. */
export function useSaving() {
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  // State chỉ đổi ở lần vẽ sau; ref chặn ngay.
  const isRunning = useRef(false);

  /** Xong việc thì gọi `done`; nút vẫn khóa nếu `done` chuyển sang trang khác. */
  const run = async (
    work: () => Promise<unknown>,
    done: () => void,
    { leaves = true }: { leaves?: boolean } = {}
  ) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setIsBusy(true);
    setMessage('');
    let isDone = false;
    try {
      await work();
      isDone = true;
      done();
    } catch (cause) {
      setMessage(
        cause instanceof AdminError
          ? cause.message
          : 'Chưa lưu được. Bấm lại giúp shop.'
      );
    }
    if (!isDone || !leaves) {
      isRunning.current = false;
      setIsBusy(false);
    }
  };

  return { run, message, isBusy };
}
