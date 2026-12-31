'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthField } from '@/components/auth/auth-field';
import { MfaRecoveryCodes, MfaSetupQr } from '@/components/auth/mfa-enrollment';
import { AuthApiError, beginVerifiedMfaReset, completeVerifiedMfaReset, loginUser, verifyLogin, type MfaSetup } from '@/lib/auth/client';
import { worksForShop } from '@/lib/auth/types';

interface LoginFormProps {
  nextPath: string;
  registered: boolean;
}

function getFieldError(
  error: AuthApiError | null,
  field: string
): string | undefined {
  return error?.fieldErrors[field];
}

export function LoginForm({ nextPath, registered }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [mfaMode, setMfaMode] = useState<'app' | 'recovery' | 'reset' | null>(null);
  const [code, setCode] = useState('');
  const [resetSetup, setResetSetup] = useState<MfaSetup | null>(null);
  const [resetCodes, setResetCodes] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [apiError, setApiError] = useState<AuthApiError | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setApiError(null);
    setPending(true);

    try {
      if (mfaMode === 'reset') {
        if (resetSetup) {
          const result = await completeVerifiedMfaReset(resetSetup.id, code.trim());
          setResetCodes(result.recoveryCodes);
          setResetSetup(null);
        } else {
          setResetSetup(await beginVerifiedMfaReset(code.trim()));
        }
        setCode('');
        return;
      }

      const loggedInUser = mfaMode ? await verifyLogin(code.trim()) : await loginUser({
        email: email.trim(),
        password,
        remember,
      });
      if ('mfaRequired' in loggedInUser) {
        setPassword('');
        setMfaMode('app');
        return;
      }
      if (mfaMode === 'recovery') {
        router.replace('/admin/security');
      } else if (
        worksForShop(loggedInUser) &&
        (!nextPath || nextPath === '/account')
      ) {
        router.replace('/admin');
      } else {
        router.replace(nextPath);
      }
      router.refresh();
    } catch (error) {
      if (error instanceof AuthApiError) {
        setApiError(error);
      } else {
        setApiError(
          new AuthApiError(
            0,
            'Không thể kết nối tới hệ thống đăng nhập. Vui lòng thử lại.'
          )
        );
      }
    } finally {
      setPending(false);
    }
  }

  function showMode(mode: typeof mfaMode) {
    setMfaMode(mode);
    setResetSetup(null);
    setCode('');
    setApiError(null);
  }

  if (resetCodes.length > 0) {
    return (
      <section className="grid gap-4" aria-label="Đã đặt lại xác thực hai lớp">
        <p role="status">Đã cài điện thoại mới. Đăng nhập lại bằng mã 6 chữ số kế tiếp từ ứng dụng.</p>
        <MfaRecoveryCodes codes={resetCodes} />
        <button type="button" className="w-fit font-semibold text-[var(--color-brand)] underline" onClick={() => {
          setResetCodes([]);
          showMode(null);
        }}>Đã lưu mã và đăng nhập lại</button>
      </section>
    );
  }

  return (
    <form
      className="space-y-5"
      aria-describedby="login-status"
      onSubmit={handleSubmit}
    >
      {!mfaMode && registered ? (
        <p className="rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] p-3 text-sm leading-6 text-[var(--color-primary)]">
          Tạo tài khoản thành công. Bạn có thể đăng nhập.
        </p>
      ) : null}

      {!mfaMode ? <>
      <AuthField
        id="login-email"
        name="email"
        type="email"
        label="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="ban@example.com"
        autoComplete="username"
        required
        maxLength={320}
        disabled={pending}
        error={getFieldError(apiError, 'email')}
      />
      <AuthField
        id="login-password"
        name="password"
        type="password"
        label="Mật khẩu"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Nhập mật khẩu"
        autoComplete="current-password"
        required
        minLength={8}
        maxLength={72}
        disabled={pending}
        error={getFieldError(apiError, 'password')}
      />

      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex min-h-10 items-center gap-2 text-[var(--color-muted)]">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            disabled={pending}
            className="h-4 w-4 accent-[var(--color-brand)]"
          />
          Ghi nhớ đăng nhập khách hàng
        </label>
        <Link
          href="/forgot-password"
          className="font-semibold text-[var(--color-brand-hover)] underline-offset-4 hover:underline"
        >
          Quên mật khẩu?
        </Link>
      </div>
      </> : mfaMode === 'reset' ? <>
        {resetSetup ? (
          <>
            <p className="text-sm">Quét QR bằng ứng dụng xác thực trên điện thoại mới rồi nhập mã 6 chữ số.</p>
            <MfaSetupQr setup={resetSetup} />
          </>
        ) : (
          <p className="text-sm">Liên hệ người vận hành cửa hàng để xác minh danh tính. Sau khi được xác minh, nhập mã đặt lại qua kênh đã được xác nhận.</p>
        )}
        <AuthField
          key={resetSetup ? 'new-factor' : 'operator-code'}
          id="login-mfa-reset-code"
          name="code"
          label={resetSetup ? 'Mã 6 chữ số từ điện thoại mới' : 'Mã đặt lại được cấp'}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode={resetSetup ? 'numeric' : 'text'}
          autoComplete={resetSetup ? 'one-time-code' : 'off'}
          pattern={resetSetup ? '[0-9]{6}' : '[0-9A-Fa-f]{48}'}
          maxLength={resetSetup ? 6 : 48}
          required
          disabled={pending}
        />
        <button type="button" className="text-sm font-medium underline" disabled={pending} onClick={() => showMode(null)}>
          Quay lại đăng nhập
        </button>
      </> : <>
        <p className="text-sm text-[var(--color-muted)]">
          {mfaMode === 'recovery' ? 'Nhập một mã khôi phục còn chưa dùng.' : 'Mở ứng dụng xác thực và nhập mã 6 chữ số.'}
        </p>
        <AuthField
          id="login-mfa-code"
          name="code"
          label={mfaMode === 'recovery' ? 'Mã khôi phục' : 'Mã xác thực'}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode={mfaMode === 'recovery' ? 'text' : 'numeric'}
          autoComplete={mfaMode === 'recovery' ? 'off' : 'one-time-code'}
          pattern={mfaMode === 'app' ? '[0-9]{6}' : undefined}
          maxLength={40}
          required
          disabled={pending}
        />
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium underline">
          <button type="button" disabled={pending} onClick={() => showMode(mfaMode === 'app' ? 'recovery' : 'app')}>
            {mfaMode === 'app' ? 'Dùng mã khôi phục' : 'Dùng mã từ ứng dụng'}
          </button>
          <button type="button" disabled={pending} onClick={() => showMode('reset')}>Mất điện thoại và mã dự phòng</button>
          <button type="button" disabled={pending} onClick={() => showMode(null)}>Quay lại đăng nhập</button>
        </div>
      </>}

      <button
        type="submit"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand)] px-5 font-semibold text-white transition-colors hover:bg-[var(--color-brand-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
      >
        {pending ? 'Đang xác minh…' : resetSetup ? 'Xác nhận điện thoại mới' : mfaMode ? 'Xác thực' : 'Đăng nhập'}
      </button>

      <div id="login-status" aria-live="polite">
        {apiError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-control)] border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-800"
          >
            <p>{apiError.message}</p>
            {apiError.requestId ? (
              <p className="mt-1 text-xs">Mã yêu cầu: {apiError.requestId}</p>
            ) : null}
          </div>
        ) : (
          <p className="rounded-[var(--radius-control)] bg-[var(--color-brand-soft)] p-3 text-xs leading-5 text-[var(--color-primary)]">
            Dùng chung máy với người khác thì nhớ đăng xuất sau khi xem xong.
          </p>
        )}
      </div>
    </form>
  );
}
