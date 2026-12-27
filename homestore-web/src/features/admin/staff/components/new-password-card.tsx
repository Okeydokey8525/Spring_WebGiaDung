'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  callButton,
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { copyText } from '@/lib/utils/copy-text';
import type { NewPassword } from '../data/staff-api';

/** Lần duy nhất xem được mật khẩu tạm, nên thay cả biểu mẫu chứ không hiện rồi tự tắt. */
export function NewPasswordCard({
  created: { account, temporaryPassword },
}: {
  created: NewPassword;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState<'yes' | 'no' | ''>('');

  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, []);

  const note = () =>
    [
      `Vào ${window.location.origin}/login`,
      `Email: ${account.email}`,
      `Mật khẩu tạm: ${temporaryPassword}`,
      'Đăng nhập xong web sẽ bảo đặt mật khẩu mới.',
    ].join('\n');

  return (
    <div className="grid max-w-xl gap-4">
      <h1
        ref={heading}
        tabIndex={-1}
        className={`${pageTitle} break-words focus:outline-none`}
      >
        Mật khẩu tạm của {account.fullName}
      </h1>
      <p className="text-[17px]">
        Gửi cho {account.fullName} ngay bây giờ. Rời trang này là không xem lại
        được, khi đó phải cấp mật khẩu khác.
      </p>
      <dl className="grid gap-3 rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] px-4 py-4">
        <div>
          <dt>Email</dt>
          <dd className="break-all text-lg font-bold">{account.email}</dd>
        </div>
        <div>
          <dt>Mật khẩu tạm</dt>
          <dd className="break-all font-mono text-[28px] font-bold leading-tight">
            {temporaryPassword}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={async () => setCopied((await copyText(note())) ? 'yes' : 'no')}
        className={callButton}
      >
        Chép tin nhắn để gửi
      </button>
      <p role="status" className="empty:hidden">
        {copied === 'yes' && 'Đã chép. Mở Zalo rồi dán vào.'}
        {copied === 'no' &&
          'Máy không cho chép. Bấm giữ vào mật khẩu để tự chép.'}
      </p>
      <Link href="/admin/staff" className={outlineButton}>
        Gửi xong rồi, về danh sách
      </Link>
    </div>
  );
}
