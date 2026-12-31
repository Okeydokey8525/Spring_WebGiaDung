'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useAdminUser } from '@/components/admin/admin-user';
import { mayOpen } from '@/lib/config/admin-navigation';
import { feedbackRequest, type Entry, type Work } from './feedback-api';

const labels = {
  REVIEW: 'Đánh giá',
  QUESTION: 'Hỏi về hàng',
  SUPPORT: 'Tin nhắn riêng',
};
const button =
  'min-h-11 rounded-lg border border-[var(--color-brand)] px-4 font-semibold text-[var(--color-brand)] disabled:opacity-40';
const PAGE_SIZE = 25;

export function AdminFeedback({ waiting }: { waiting: boolean }) {
  const [page, setPage] = useState(0);
  const [kind, setKind] = useState('');
  const [handled, setHandled] = useState(waiting ? 'false' : '');
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Work[] | null>(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ page: String(page) });
    if (kind) params.set('kind', kind);
    if (handled) params.set('handled', handled);
    if (query) params.set('q', query);
    feedbackRequest<Work[]>(`admin/feedback?${params}`).then(
      (next) => {
        if (live) setRows(next);
      },
      (failure: Error) => {
        if (live) setError(failure.message);
      }
    );
    return () => {
      live = false;
    };
  }, [page, revision, kind, handled, query]);

  const go = (target: number) => {
    setRows(null);
    setError('');
    setPage(target);
  };

  return (
    <section>
      <h1 className="text-3xl font-bold text-[var(--color-brand-hover)]">
        Phản hồi khách hàng
      </h1>
      <p className="mt-2">
        Trả lời tin nhắn riêng, duyệt đánh giá và câu hỏi về sản phẩm.
      </p>
      <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (typed.trim() === query) return;
        setQuery(typed.trim());
        go(0);
      }}>
        <label className="grid gap-1 font-medium">Tìm khách hoặc nội dung
          <input value={typed} maxLength={100} onChange={(event) => setTyped(event.target.value)} className={button} />
        </label>
        <button className={button}>Tìm</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-3">
        <label className="grid gap-1 font-medium">
          Loại phản hồi
          <select className={button} value={kind} onChange={(event) => {
            setKind(event.target.value);
            go(0);
          }}>
            <option value="">Tất cả</option>
            {Object.entries(labels).map(([value, label]) =>
              <option key={value} value={value}>{label}</option>
            )}
          </select>
        </label>
        <label className="grid gap-1 font-medium">
          Trạng thái
          <select className={button} value={handled} onChange={(event) => {
            setHandled(event.target.value);
            go(0);
          }}>
            <option value="">Tất cả</option>
            <option value="false">Chờ xử lý</option>
            <option value="true">Đã xử lý</option>
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-[var(--color-price)]">
          {error}
        </p>
      )}
      {!rows && !error && (
        <p className="mt-4" role="status">
          Đang tải…
        </p>
      )}
      {rows?.length === 0 && (
        <p className="mt-4">Chưa có phản hồi ở trang này.</p>
      )}
      <div className="mt-4 grid gap-3">
        {rows?.slice(0, PAGE_SIZE).map((row) => (
          <ReplyForm
            key={`${row.id}-${row.handled}-${row.visible}`}
            row={row}
            onSaved={() => setRevision((value) => value + 1)}
          />
        ))}
      </div>
      {(page > 0 || (rows?.length ?? 0) > PAGE_SIZE) && (
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            className={button}
            disabled={page === 0}
            onClick={() => go(page - 1)}
          >
            Trang trước
          </button>
          <button
            type="button"
            className={button}
            disabled={(rows?.length ?? 0) <= PAGE_SIZE}
            onClick={() => go(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
    </section>
  );
}

function ReplyForm({ row, onSaved }: { row: Work; onSaved: () => void }) {
  const [reply, setReply] = useState(row.reply ?? '');
  const canViewOrders = mayOpen(useAdminUser(), { part: 'ORDERS' });
  const [conversation, setConversation] = useState<Entry[] | null>(null);
  const [conversationError, setConversationError] = useState('');
  const openConversation = async () => {
    if (conversation) return setConversation(null);
    setConversationError('');
    try {
      setConversation(await feedbackRequest<Entry[]>('admin/feedback/' + row.id + '/conversation'));
    } catch {
      setConversationError('Chưa tải được cuộc trò chuyện.');
    }
  };
  const [publish, setPublish] = useState(row.visible);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const privateMessage = row.kind === 'SUPPORT';

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      await feedbackRequest(`admin/feedback/${row.id}`, 'PUT', {
        reply,
        publish: !privateMessage && publish,
      });
      setNotice('Đã lưu.');
      onSaved();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Chưa lưu được.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="rounded-xl border border-[var(--color-border)] bg-white p-4"
    >
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-bold">
          {labels[row.kind]} · {row.customer}
          {row.product && ` · ${row.product}`}
        </p>
        <p>{row.handled ? 'Đã xử lý' : 'Chờ xử lý'}</p>
      </div>
      {row.rating && <p className="mt-1 font-semibold">{row.rating}/5 sao</p>}
      <p className="my-2 whitespace-pre-wrap break-words">{row.body}</p>
      <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
        {privateMessage && <button type="button" className="min-h-11 underline" onClick={openConversation}
          aria-expanded={Boolean(conversation)}>{conversation ? 'Ẩn cuộc trò chuyện' : 'Xem cuộc trò chuyện'}</button>}
        {canViewOrders && row.orderId && <Link className="inline-flex min-h-11 items-center underline"
          href={'/admin/orders/' + row.orderId}>Mở đơn gần nhất</Link>}
      </div>
      {conversationError && <p role="alert">{conversationError}</p>}
      {conversation && <ol className="mb-3 max-h-64 overflow-y-auto rounded-lg bg-[var(--color-surface-subtle)] p-3">
        {conversation.map((entry) => <li key={entry.id} className="border-b border-[var(--color-border)] py-2">
          <p className="whitespace-pre-wrap break-words"><strong>Khách:</strong> {entry.body}</p>
          {entry.reply && <p className="whitespace-pre-wrap break-words"><strong>Shop:</strong> {entry.reply}</p>}
        </li>)}
      </ol>}
      <label className="block text-sm font-semibold">
        Trả lời của shop
        <textarea
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          rows={2}
          required={privateMessage}
          maxLength={1000}
          className="mt-1 block w-full rounded-lg border border-[var(--color-border)] p-2 text-base"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {!privateMessage && (
          <label className="inline-flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={publish}
              onChange={(event) => setPublish(event.target.checked)}
              className="size-5 accent-[var(--color-brand)]"
            />
            Hiện trên trang sản phẩm
          </label>
        )}
        <button className={button} disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu phản hồi'}
        </button>
        {notice && <span role="status">{notice}</span>}
      </div>
    </form>
  );
}
