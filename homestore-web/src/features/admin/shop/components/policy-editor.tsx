'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { errorBox, inputBox, mainButton, outlineButton } from '@/features/admin/goods/components/styles';
import { adminRequest } from '@/features/admin/request';
import { type PolicyKind, shopPolicies } from '@/features/shop/model/shop-policies';

type Draft = { kind: PolicyKind; draftBody: string; publishedBody: string | null };
type Action = 'SAVE_DRAFT' | 'PUBLISH' | 'HIDE';

const policyFields = {
  SHIPPING: ['Khu vực giao hàng', 'Cách tính phí và thời gian giao dự kiến', 'Cách xử lý khi giao trễ hoặc không liên lạc được'],
  RETURNS: ['Thời hạn và điều kiện đổi trả', 'Cách gửi yêu cầu và nơi gửi hàng', 'Bên chịu phí giao và cách hoàn tiền'],
};

const notices: Record<Action, string> = {
  SAVE_DRAFT: 'Đã lưu nháp.',
  PUBLISH: 'Đã công bố.',
  HIDE: 'Đã ẩn chính sách.',
};

const load = () => adminRequest<Draft[]>('/shop/policies');

export function PolicyEditor() {
  return (
    <LoadGate load={load}>
      {(drafts) => (
        <div className="grid max-w-4xl gap-5">
          {(['SHIPPING', 'RETURNS'] as const).map((kind) => {
            const draft = drafts.find((entry) => entry.kind === kind);
            return draft && <PolicyForm key={kind} initial={draft} />;
          })}
        </div>
      )}
    </LoadGate>
  );
}

function PolicyForm({ initial }: { initial: Draft }) {
  const { kind } = initial;
  const { href, title } = shopPolicies[kind];
  const [draft, setDraft] = useState(initial);
  const [body, setBody] = useState(initial.draftBody);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const running = useRef(false);

  const edit = async (action: Action) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const updated = await adminRequest<Draft>(`/shop/policies/${kind}`, {
        method: 'PUT',
        body: { action, body: action === 'HIDE' ? null : body },
      });
      setDraft(updated);
      if (action !== 'HIDE') setBody(updated.draftBody);
      setMessage(notices[action]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa lưu được chính sách. Thử lại.');
    } finally {
      setBusy(false);
      running.current = false;
    }
  };

  return (
    <section aria-label={title} className="grid gap-3 rounded-xl border border-[var(--color-border)] p-4 sm:p-6">
      <h2 className="text-xl font-bold text-[var(--color-brand)]">{title}</h2>
      <p className="text-sm text-[var(--color-muted)]">
        {draft.publishedBody ? 'Đang công bố.' : 'Chưa công bố.'}
        {draft.publishedBody && draft.draftBody !== draft.publishedBody && ' Có bản nháp mới.'}
        {body !== draft.draftBody && ' Có thay đổi chưa lưu.'}
      </p>
      <label className="grid gap-2 font-medium">
        Nội dung {title.toLowerCase()}
        <textarea value={body} onChange={(event) => setBody(event.target.value)}
          maxLength={20_000} rows={8} disabled={busy}
          placeholder={policyFields[kind].join('\n')}
          className={`${inputBox} w-full font-normal`} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || body === draft.draftBody}
          className={`${outlineButton} disabled:opacity-50`} onClick={() => edit('SAVE_DRAFT')}>Lưu nháp</button>
        <button type="button" disabled={busy || !body.trim() || body.trim() === draft.publishedBody}
          className={`${mainButton} disabled:opacity-50`} onClick={() => edit('PUBLISH')}>Công bố</button>
        {draft.publishedBody && (
          <>
            <button type="button" disabled={busy} className={outlineButton} onClick={() => edit('HIDE')}>Ẩn chính sách</button>
            <Link href={href} className={outlineButton}>Xem trang khách</Link>
          </>
        )}
      </div>
      <p role="status" className="text-sm empty:hidden">{message}</p>
      {error && <p className={errorBox} role="alert">{error}</p>}
    </section>
  );
}
