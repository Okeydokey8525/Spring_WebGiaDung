'use client';

import { type FormEvent, useRef, useState } from 'react';
import { MfaRecoveryCodes, MfaSetupQr } from '@/components/auth/mfa-enrollment';
import { Field } from '@/features/admin/goods/components/fields';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { beginMfaSetup, enableMfa, fetchMfaOverview, type MfaOverview, type MfaResetEvent, type MfaSetup } from '@/lib/auth/client';
import { SecurityEmail } from './security-email';

const resetLabels: Record<MfaResetEvent['state'], string> = {
  PENDING: 'Chờ xác nhận điện thoại mới',
  EXPIRED: 'Hết hạn',
  REVOKED: 'Đã thu hồi',
  COMPLETED: 'Đã đặt lại',
};

const formatDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

export function MfaSettings() {
  return <LoadGate load={fetchMfaOverview}>{(status) => <Settings initial={status} />}</LoadGate>;
}

function Settings({ initial }: { initial: MfaOverview }) {
  const [status, setStatus] = useState(initial);
  const [password, setPassword] = useState('');
  const [currentCode, setCurrentCode] = useState('');
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [nextCode, setNextCode] = useState('');
  const [recovery, setRecovery] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try {
      if (setup) {
        const result = await enableMfa(setup.id, nextCode.trim());
        setSetup(null);
        setNextCode('');
        setRecovery(result.recoveryCodes);
        setStatus({
          available: true,
          enabled: true,
          remainingRecoveryCodes: result.recoveryCodes.length,
          needsCurrentCode: false,
          resetHistory: status.resetHistory.map((event) => event.state === 'PENDING' ? { ...event, state: 'REVOKED' } : event),
        });
      } else {
        const result = await beginMfaSetup(password, currentCode || undefined);
        setPassword('');
        setCurrentCode('');
        setSetup(result);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được. Vui lòng thử lại.');
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return (
    <>
    <section className="mt-5 grid max-w-xl gap-4 rounded-xl border border-[var(--color-border)] p-4 sm:p-6">
      <p className="font-semibold text-[var(--color-brand)]" role="status">
        {status.enabled ? `Đang bật · Còn ${status.remainingRecoveryCodes} mã khôi phục` : 'Chưa bật'}
      </p>
      {!status.available && <p className={errorBox}>Máy chủ chưa sẵn sàng tạo mã cài đặt.</p>}
      {recovery.length > 0 ? (
        <>
          <MfaRecoveryCodes codes={recovery} />
          <button type="button" className={`${outlineButton} w-fit`} onClick={() => setRecovery([])}>Đã lưu mã</button>
        </>
      ) : status.available && (
        <form className="grid gap-4" onSubmit={submit}>
          {setup ? (
            <>
              <p>Quét mã bằng ứng dụng xác thực trên điện thoại cần dùng. Mã cài đặt có hiệu lực 10 phút.</p>
              <MfaSetupQr setup={setup} />
              <Field id="mfa-next-code" label="Mã 6 chữ số trên điện thoại">
                <input id="mfa-next-code" className={inputBox} inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" maxLength={6} required disabled={busy} value={nextCode}
                  onChange={(event) => setNextCode(event.target.value)} />
              </Field>
            </>
          ) : (
            <>
              <p>{status.enabled
                ? 'Khi cài thiết bị mới, bộ mã khôi phục cũ và các phiên đăng nhập khác sẽ hết hiệu lực.'
                : 'Mỗi lần đăng nhập quản trị, bạn sẽ cần mật khẩu và mã từ ứng dụng xác thực.'}</p>
              <Field id="mfa-password" label="Mật khẩu hiện tại">
                <input id="mfa-password" className={inputBox} type="password" autoComplete="current-password"
                  required maxLength={72} disabled={busy} value={password} onChange={(event) => setPassword(event.target.value)} />
              </Field>
              {status.needsCurrentCode && <Field id="mfa-current-code" label="Mã 6 chữ số từ điện thoại đang dùng">
                <input id="mfa-current-code" className={inputBox} inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" required maxLength={6} disabled={busy} value={currentCode}
                  onChange={(event) => setCurrentCode(event.target.value)} />
              </Field>}
            </>
          )}
          {error && <p role="alert" className={errorBox}>{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className={mainButton}>
              {busy ? 'Đang xử lý…' : setup ? 'Xác nhận và lưu' : status.enabled ? 'Cài điện thoại mới' : 'Bật xác thực hai lớp'}
            </button>
            {setup && <button type="button" className={outlineButton} disabled={busy} onClick={() => {
              setSetup(null);
              setNextCode('');
              setError('');
            }}>Quay lại</button>}
          </div>
        </form>
      )}
    </section>
    <SecurityEmail mfaEnabled={status.enabled} />
    <section className="mt-5 grid max-w-xl gap-3 rounded-xl border border-[var(--color-border)] p-4 sm:p-6">
      <h2 className="text-lg font-bold">Lịch sử đặt lại sau xác minh</h2>
      {status.resetHistory.length === 0 ? <p>Chưa có lượt đặt lại nào.</p> : <ul className="divide-y divide-[var(--color-border)]">
        {status.resetHistory.map((event, index) => (
          <li key={`${event.reference}-${event.issuedAt}-${index}`} className="grid gap-1 py-2 text-sm">
            <span className="font-semibold">{resetLabels[event.state]} · <span className="break-all">{event.reference}</span></span>
            <span>Cấp mã lúc {formatDate.format(new Date(event.issuedAt))}</span>
            {event.completedAt && <span>Hoàn tất lúc {formatDate.format(new Date(event.completedAt))}</span>}
          </li>
        ))}
      </ul>}
    </section>
    </>
  );
}
