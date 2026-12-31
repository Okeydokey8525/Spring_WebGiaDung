'use client';

import { type FormEvent, useState } from 'react';
import { Field } from '@/features/admin/goods/components/fields';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { confirmSecurityEmail, fetchSecurityEmail, sendSecurityTestEmail, startSecurityEmailVerification, type SecurityEmailStatus } from '@/lib/auth/client';

export function SecurityEmail({ mfaEnabled }: { mfaEnabled: boolean }) {
  return (
    <section className="mt-5 grid max-w-xl gap-3 rounded-xl border border-[var(--color-border)] p-4 sm:p-6">
      <h2 className="text-lg font-bold">Email thông báo bảo mật</h2>
      {mfaEnabled ? <LoadGate load={fetchSecurityEmail}>{(data) => <EmailVerification initial={data} />}</LoadGate>
        : <p>Bật xác thực hai lớp để xác minh email nhận cảnh báo.</p>}
    </section>
  );
}

function EmailVerification({ initial }: { initial: SecurityEmailStatus }) {
  const [status, setStatus] = useState(initial);
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [testQueued, setTestQueued] = useState(false);

  async function sendTest() {
    setBusy(true);
    setError('');
    setTestQueued(false);
    try {
      setTestQueued((await sendSecurityTestEmail()).queued);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa gửi được thư thử.');
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setStatus(await startSecurityEmailVerification());
      setCode('');
      setAwaitingCode(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa gửi được thư xác minh.');
    } finally {
      setBusy(false);
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setStatus(await confirmSecurityEmail(code));
      setCode('');
      setAwaitingCode(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa xác minh được email bảo mật.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="break-all text-sm">{status.email}</p>
      <p role="status" className="font-semibold">
        {status.verifiedAt ? 'Email đã xác minh' : 'Email chưa xác minh'}
      </p>
      {status.verifiedAt && <p className="text-sm">Email này nhận cảnh báo khi có mã đặt lại được cấp hoặc tài khoản được khôi phục.</p>}
      {status.verifiedAt && status.available && <button type="button" className={`${outlineButton} w-fit`} disabled={busy} onClick={sendTest}>
        Gửi thử cảnh báo
      </button>}
      {testQueued && <p role="status" className="text-sm">Đã xếp thư thử. Kiểm tra hộp thư đến hoặc thư rác.</p>}
      {!status.available ? <p className="text-sm">Máy chủ chưa sẵn sàng gửi thư.</p> : !status.verifiedAt && (
        awaitingCode ? (
          <form className="grid gap-3" onSubmit={confirm}>
            <p className="text-sm">Kiểm tra hộp thư rồi nhập mã xác minh email trong vòng 10 phút.</p>
            <Field id="security-email-code" label="Mã xác minh email gồm 8 chữ số">
              <input id="security-email-code" className={inputBox} inputMode="numeric" autoComplete="one-time-code"
                pattern="[0-9]{8}" maxLength={8} value={code} required disabled={busy}
                onChange={(event) => setCode(event.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <button className={mainButton} disabled={busy} type="submit">Xác minh email</button>
              <button className={outlineButton} disabled={busy} type="button" onClick={send}>Gửi lại thư</button>
            </div>
          </form>
        ) : status.needsRecentMfa ? <p className="text-sm">Đăng xuất rồi đăng nhập bằng xác thực hai lớp để gửi thư xác minh.</p>
          : <button type="button" className={`${mainButton} w-fit`} disabled={busy} onClick={send}>Gửi thư xác minh</button>
      )}
      {error && <p role="alert" className={errorBox}>{error}</p>}
    </>
  );
}
