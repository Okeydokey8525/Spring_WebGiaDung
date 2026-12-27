'use client';

import React, { useState } from 'react';
import { changeCustomerPassword } from '@/features/account/data/account-api';
import { Field } from '@/features/admin/goods/components/fields';
import {
  errorBox,
  focusRing,
  inputBox,
  mainButton,
} from '@/features/admin/goods/components/styles';
import { AdminError } from '@/features/admin/request';
import { useSaving } from '@/features/admin/use-saving';

const SHORTEST = 8;
const LONGEST = 72;

export function ChangePasswordForm({
  currentLabel,
  onDone,
}: {
  currentLabel: string;
  onDone: () => void;
}) {
  const { run, message, isBusy } = useSaving();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [isShown, setIsShown] = useState(false);
  const [isTried, setIsTried] = useState(false);

  const currentError =
    isTried && !current ? 'Nhập mật khẩu đang dùng.' : undefined;
  const nextError =
    isTried && next.length < SHORTEST
      ? `Mật khẩu mới phải từ ${SHORTEST} chữ trở lên.`
      : undefined;

  const save = () => {
    setIsTried(true);
    if (!current || next.length < SHORTEST) {
      document
        .getElementById(current ? 'mat-khau-moi' : 'mat-khau-cu')
        ?.focus();
      return;
    }
    run(
      () =>
        changeCustomerPassword({
          currentPassword: current,
          newPassword: next,
          confirmPassword: next,
        }).catch((cause: unknown) => {
          throw new AdminError(
            cause instanceof Error && !(cause instanceof TypeError)
              ? cause.message
              : 'Mạng đang chậm hoặc mất. Kiểm tra mạng rồi bấm lại.'
          );
        }),
      () => {
        setCurrent('');
        setNext('');
        setIsTried(false);
        onDone();
      },
      { leaves: false }
    );
  };

  const type = isShown ? 'text' : 'password';
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-md gap-5"
    >
      <Field id="mat-khau-cu" label={currentLabel} error={currentError}>
        <input
          id="mat-khau-cu"
          type={type}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={LONGEST}
          value={current}
          aria-invalid={Boolean(currentError) || undefined}
          aria-describedby="mat-khau-cu-ghi-chu"
          onChange={(event) => setCurrent(event.target.value)}
          className={inputBox}
        />
      </Field>
      <Field
        id="mat-khau-moi"
        label="Mật khẩu mới"
        hint={`Từ ${SHORTEST} chữ trở lên, đừng dùng số điện thoại hay ngày sinh.`}
        error={nextError}
      >
        <input
          id="mat-khau-moi"
          type={type}
          autoComplete="new-password"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={LONGEST}
          value={next}
          aria-invalid={Boolean(nextError) || undefined}
          aria-describedby="mat-khau-moi-ghi-chu"
          onChange={(event) => setNext(event.target.value)}
          className={inputBox}
        />
      </Field>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={isShown}
          onChange={(event) => setIsShown(event.target.checked)}
          className={`h-6 w-6 accent-[var(--color-brand)] ${focusRing}`}
        />
        Hiện mật khẩu để xem lại
      </label>
      <p role="alert" className={`${errorBox} empty:hidden`}>
        {message}
      </p>
      <button type="submit" aria-disabled={isBusy} className={mainButton}>
        {isBusy ? 'Đang lưu…' : 'Đổi mật khẩu'}
      </button>
    </form>
  );
}
