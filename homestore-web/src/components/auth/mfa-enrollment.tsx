import type { MfaSetup } from '@/lib/auth/client';

export function MfaSetupQr({ setup }: { setup: MfaSetup }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- local QR returned as a data URL */}
      <img className="h-auto max-w-full" width={240} height={240} alt="Mã QR cài đặt xác thực hai lớp" src={setup.qrDataUrl} />
      <details>
        <summary className="cursor-pointer font-medium underline">Nhập khóa thủ công</summary>
        <p className="mt-2 break-all font-mono" aria-label="Khóa cài đặt">{setup.manualKey}</p>
      </details>
    </>
  );
}

export function MfaRecoveryCodes({ codes }: { codes: string[] }) {
  function download() {
    const file = new Blob([codes.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tram-ank-ma-khoi-phuc.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <h2 className="text-lg font-bold">Lưu mã khôi phục</h2>
      <p>Các mã chỉ hiện một lần. Cất riêng khỏi điện thoại dùng để xác thực.</p>
      <ul className="grid gap-1.5 rounded-lg bg-[var(--color-surface-subtle)] p-3 font-mono text-sm lg:grid-cols-2">
        {codes.map((code) => <li key={code} className="break-all">{code}</li>)}
      </ul>
      <button type="button" className="w-fit font-semibold text-[var(--color-brand)] underline" onClick={download}>
        Tải mã khôi phục
      </button>
    </>
  );
}
