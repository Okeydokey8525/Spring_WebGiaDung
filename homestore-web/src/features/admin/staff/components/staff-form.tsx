'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminUser } from '@/components/admin/admin-user';
import { Field } from '@/features/admin/goods/components/fields';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { SaveBar } from '@/features/admin/goods/components/save-bar';
import {
  choiceChip,
  focusRing,
  inputBox,
  outlineButton,
  pageTitle,
} from '@/features/admin/goods/components/styles';
import { ConfirmDialog } from '@/features/admin/orders/components/confirm-dialog';
import { useSaving } from '@/features/admin/use-saving';
import type { StaffPart } from '@/lib/auth/types';
import {
  createStaff,
  fetchStaffAccount,
  type NewPassword,
  resetStaffPassword,
  setStaffActive,
  type StaffAccount,
  updateStaff,
} from '../data/staff-api';
import { allParts, staffParts } from '../model/staff-parts';
import { NewPasswordCard } from './new-password-card';

const LIST = '/admin/staff';

export function StaffEditor({ id }: { id: number }) {
  const load = useCallback(() => fetchStaffAccount(id), [id]);
  return (
    <LoadGate load={load}>
      {(account) => <StaffForm account={account} />}
    </LoadGate>
  );
}

export function StaffForm({ account }: { account?: StaffAccount }) {
  const router = useRouter();
  const isOwn = useAdminUser().id === account?.id;
  const { run, message, isBusy } = useSaving();
  const [fullName, setFullName] = useState(account?.fullName ?? '');
  const [email, setEmail] = useState('');
  const [owner, setOwner] = useState(account?.owner ?? false);
  const [parts, setParts] = useState<StaffPart[]>(
    account?.owner ? allParts : (account?.parts ?? allParts)
  );
  const [created, setCreated] = useState<NewPassword | null>(null);
  const [asking, setAsking] = useState<'lock' | 'password' | null>(null);
  const [isTried, setIsTried] = useState(false);

  const errors = {
    ten: !fullName.trim() && 'Nhập tên người dùng tài khoản này.',
    email:
      !account &&
      !/^\S+@\S+\.\S+$/.test(email.trim()) &&
      'Nhập email, ví dụ lan@gmail.com.',
    phan: !owner && parts.length === 0 && 'Chọn ít nhất một phần.',
  };
  const errorOf = (key: keyof typeof errors) =>
    (isTried && errors[key]) || undefined;

  const save = () => {
    setIsTried(true);
    const wrong = (['ten', 'email', 'phan'] as const).find(
      (key) => errors[key]
    );
    if (wrong) {
      document.getElementById(`tai-khoan-${wrong}`)?.focus();
      return;
    }
    const access = {
      fullName: fullName.trim(),
      owner,
      parts: owner ? [] : parts,
    };
    if (account)
      run(
        () => updateStaff(account.id, access),
        () => router.push(LIST)
      );
    else
      run(
        async () => setCreated(await createStaff(email.trim(), access)),
        () => {}
      );
  };

  if (created) return <NewPasswordCard created={created} />;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="grid max-w-2xl grid-cols-1 gap-6"
    >
      <h1 className={`${pageTitle} break-words`}>
        {account ? account.fullName : 'Thêm tài khoản'}
      </h1>
      <Field id="tai-khoan-ten" label="Tên" error={errorOf('ten')}>
        <input
          id="tai-khoan-ten"
          type="text"
          maxLength={120}
          autoComplete="off"
          value={fullName}
          aria-invalid={Boolean(errorOf('ten')) || undefined}
          aria-describedby="tai-khoan-ten-ghi-chu"
          onChange={(event) => setFullName(event.target.value)}
          className={inputBox}
        />
      </Field>
      {account ? (
        <div>
          <p className="font-bold">Email đăng nhập</p>
          <p className="mt-1 break-all text-[17px]">{account.email}</p>
        </div>
      ) : (
        <Field
          id="tai-khoan-email"
          label="Email đăng nhập"
          hint="Web không gửi thư tới đây, chỉ dùng để đăng nhập."
          error={errorOf('email')}
        >
          <input
            id="tai-khoan-email"
            type="email"
            maxLength={320}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            aria-invalid={Boolean(errorOf('email')) || undefined}
            aria-describedby="tai-khoan-email-ghi-chu"
            onChange={(event) => setEmail(event.target.value)}
            className={inputBox}
          />
        </Field>
      )}

      {isOwn ? (
        <p className="text-[17px]">
          Đây là tài khoản của bạn. Muốn đổi chức vụ hoặc khóa thì nhờ một quản
          trị viên khác làm.
        </p>
      ) : (
        <Access
          owner={owner}
          parts={parts}
          error={errorOf('phan')}
          onChange={(nextOwner, nextParts) => {
            setOwner(nextOwner);
            setParts(nextParts);
          }}
        />
      )}

      {account && !isOwn && (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => !isBusy && setAsking('password')}
            className={outlineButton}
          >
            Cấp mật khẩu tạm
          </button>
          <button
            type="button"
            onClick={() => !isBusy && setAsking('lock')}
            className={outlineButton}
          >
            {account.active ? 'Khóa tài khoản' : 'Mở khóa'}
          </button>
        </div>
      )}
      {account && asking === 'password' && (
        <ConfirmDialog
          title={`Cấp mật khẩu tạm cho ${account.fullName}?`}
          confirmLabel="Cấp mật khẩu tạm"
          onConfirm={() =>
            run(
              async () => setCreated(await resetStaffPassword(account.id)),
              () => {}
            )
          }
          onClose={() => setAsking(null)}
        >
          <p>
            Dùng khi người này quên mật khẩu. Mật khẩu cũ hết dùng được, máy nào
            đang đăng nhập thì bị thoát ra.
          </p>
        </ConfirmDialog>
      )}
      {account && asking === 'lock' && (
        <ConfirmDialog
          title={`${account.active ? 'Khóa' : 'Mở khóa'} ${account.fullName}?`}
          confirmLabel={account.active ? 'Khóa tài khoản' : 'Mở khóa'}
          onConfirm={() =>
            run(
              () => setStaffActive(account.id, !account.active),
              () => router.push(LIST)
            )
          }
          onClose={() => setAsking(null)}
        >
          <p>
            {account.active
              ? 'Người này bị thoát ra ngay và không đăng nhập lại được. Những việc đã làm vẫn còn.'
              : 'Người này đăng nhập lại được bằng mật khẩu cũ.'}
          </p>
        </ConfirmDialog>
      )}

      <SaveBar
        label={account ? 'Lưu thay đổi' : 'Thêm tài khoản'}
        isBusy={isBusy}
        message={
          errorOf('ten') ?? errorOf('email') ?? errorOf('phan') ?? message
        }
      />
    </form>
  );
}

function Access({
  owner,
  parts,
  error,
  onChange,
}: {
  owner: boolean;
  parts: StaffPart[];
  error?: string;
  onChange: (owner: boolean, parts: StaffPart[]) => void;
}) {
  return (
    <>
      <fieldset>
        <legend className="mb-1.5 font-bold">Chức vụ</legend>
        <div className="flex flex-wrap gap-2.5">
          <label className={choiceChip}>
            <input
              type="radio"
              name="chuc-vu"
              className="sr-only"
              checked={!owner}
              onChange={() => onChange(false, parts)}
            />
            Bán hàng
          </label>
          <label className={choiceChip}>
            <input
              type="radio"
              name="chuc-vu"
              className="sr-only"
              checked={owner}
              onChange={() => onChange(true, parts)}
            />
            Quản trị viên
          </label>
        </div>
      </fieldset>

      {owner ? (
        <p className="text-[17px]">
          Làm được mọi việc, kể cả sửa thông tin shop, xem nhật ký, thêm và khóa
          tài khoản khác.
        </p>
      ) : (
        <fieldset aria-describedby="tai-khoan-phan-loi">
          <legend className="font-bold">Được mở những phần</legend>
          <p
            id="tai-khoan-phan-loi"
            className="mt-1 font-medium text-[var(--color-price)] empty:hidden"
          >
            {error}
          </p>
          <ul className="mt-1">
            {staffParts.map(({ part, label, does }, index) => (
              <li
                key={part}
                className="border-b-2 border-[var(--color-brand-soft)]"
              >
                <label className="flex min-h-14 cursor-pointer items-center gap-3.5 py-2">
                  <input
                    id={index === 0 ? 'tai-khoan-phan' : undefined}
                    type="checkbox"
                    checked={parts.includes(part)}
                    onChange={(event) =>
                      onChange(
                        false,
                        event.target.checked
                          ? [...parts, part]
                          : parts.filter((one) => one !== part)
                      )
                    }
                    className={`h-7 w-7 shrink-0 accent-[var(--color-brand)] ${focusRing}`}
                  />
                  <span className="min-w-0">
                    <span className="block text-[17px] font-bold">{label}</span>
                    <span className="block text-[15px] text-[var(--color-muted)]">
                      {does}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </>
  );
}
