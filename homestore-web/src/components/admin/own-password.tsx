'use client';

import React, { useState } from 'react';
import { ChangePasswordForm } from './change-password-form';

export function OwnPassword() {
  const [isDone, setIsDone] = useState(false);
  return (
    <div className="mt-5">
      <p
        role="status"
        className="mb-5 max-w-md rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] px-4 py-3 font-medium empty:hidden"
      >
        {isDone &&
          'Đã đổi mật khẩu. Máy khác đang đăng nhập tài khoản này phải đăng nhập lại.'}
      </p>
      <ChangePasswordForm
        currentLabel="Mật khẩu đang dùng"
        onDone={() => setIsDone(true)}
      />
    </div>
  );
}
