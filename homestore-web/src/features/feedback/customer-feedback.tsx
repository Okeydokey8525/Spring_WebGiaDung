'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { fetchCurrentUser } from '@/lib/auth/client';
import { feedbackRequest, type Entry } from './feedback-api';

const controls = 'min-h-11 rounded-lg border border-[var(--color-border)] px-3';

export function CustomerFeedback({ slug }: { slug?: string }) {
  const path = slug
    ? `products/${encodeURIComponent(slug)}/feedback`
    : 'support';
  const [entries, setEntries] = useState<Entry[]>([]);
  const [canPost, setCanPost] = useState<boolean | null>(null);
  const [kind, setKind] = useState<'QUESTION' | 'REVIEW'>('QUESTION');
  const [body, setBody] = useState('');
  const [thread, setThread] = useState<number | null>(null);
  const [rating, setRating] = useState(5);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let live = true;
    async function load() {
      const user = await fetchCurrentUser().catch(() => null);
      const allowed = user?.role === 'CUSTOMER';
      if (!live) return;
      setCanPost(allowed);
      if (!slug && !allowed) return;
      try {
        const entries = await feedbackRequest<Entry[]>(path);
        if (live) setEntries(entries);
      } catch (error) {
        if (live)
          setNotice(
            error instanceof Error ? error.message : 'Chưa tải được phản hồi.'
          );
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, [path, slug]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() || pending) return;
    setPending(true);
    setNotice('');
    try {
      await feedbackRequest(
        path,
        'POST',
        slug
          ? {
              body: body.trim(),
              kind,
              rating: kind === 'REVIEW' ? rating : null,
            }
          : { body: body.trim(), threadId: thread }
      );
      setBody('');
      setThread(null);
      setNotice(
        slug ? 'Đã gửi. Shop sẽ xem trước khi hiển thị.' : 'Đã gửi cho shop.'
      );
      if (!slug) setEntries(await feedbackRequest<Entry[]>(path));
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : 'Chưa gửi được phản hồi.'
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      id={slug ? 'phan-hoi' : 'nhan-shop'}
      className="scroll-mt-28 rounded-xl border border-[var(--color-border)] bg-white p-4 sm:p-6"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-brand-hover)]">
            {slug ? 'Đánh giá và hỏi đáp' : 'Nhắn cho shop'}
          </h2>
          <p className="mt-2 text-[var(--color-muted)]">
            {slug
              ? 'Hỏi về món này hoặc chia sẻ nhận xét sau khi nhận hàng.'
              : 'Gửi câu hỏi và quay lại đây để xem shop trả lời.'}
          </p>
          {canPost === false && (
            <Link
              href={`/login?next=${encodeURIComponent(slug ? `/products/${slug}#phan-hoi` : '/#nhan-shop')}`}
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-[var(--color-brand)] underline"
            >
              Đăng nhập bằng tài khoản khách hàng
            </Link>
          )}
          {canPost && (
            <form onSubmit={send} className="mt-4 grid gap-2">
              {slug && (
                <div className="flex flex-wrap gap-3">
                  <select
                    className={controls}
                    aria-label="Loại phản hồi"
                    value={kind}
                    onChange={(event) =>
                      setKind(
                        event.target.value === 'REVIEW' ? 'REVIEW' : 'QUESTION'
                      )
                    }
                  >
                    <option value="QUESTION">Đặt câu hỏi</option>
                    <option value="REVIEW">Viết đánh giá</option>
                  </select>
                  {kind === 'REVIEW' && (
                    <select
                      className={controls}
                      aria-label="Số sao"
                      value={rating}
                      onChange={(event) =>
                        setRating(Number(event.target.value))
                      }
                    >
                      {[5, 4, 3, 2, 1].map((value) => (
                        <option key={value} value={value}>
                          {value} sao
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
              {thread && <p className="text-sm">Đang viết tiếp tin #{thread}{' '}
                <button type="button" className="min-h-11 underline" onClick={() => setThread(null)}>Gửi tin mới</button>
              </p>}
              <textarea
                id={slug ? undefined : 'noi-dung-ho-tro'}
                required
                maxLength={1000}
                rows={3}
                aria-label="Nội dung tin nhắn"
                placeholder={
                  slug
                    ? 'Nhập câu hỏi hoặc nhận xét'
                    : 'Anh/chị cần shop giúp gì?'
                }
                className={`${controls} py-2`}
                value={body}
                onChange={(event) => setBody(event.target.value)}
              />
              <button
                disabled={pending || !body.trim()}
                className="min-h-11 justify-self-start rounded-lg bg-[var(--color-brand)] px-5 font-semibold text-white disabled:opacity-50"
              >
                {pending ? 'Đang gửi…' : 'Gửi'}
              </button>
            </form>
          )}
          {notice && (
            <p role="status" className="mt-3">
              {notice}
            </p>
          )}
        </div>
        {(slug || canPost) && (
          <div>
            <h3 className="font-bold">
              {slug ? 'Phản hồi từ khách hàng' : 'Tin nhắn của bạn'}
            </h3>
            {entries.length === 0 && (
              <p className="mt-2 text-[var(--color-muted)]">
                {slug ? 'Chưa có phản hồi.' : 'Chưa có tin nhắn.'}
              </p>
            )}
            <ul className="max-h-[28rem] divide-y divide-[var(--color-border)] overflow-y-auto">
              {entries.map((entry) => (
                <li key={entry.id} className="py-3">
                  {entry.kind === 'REVIEW' && (
                    <p className="font-semibold text-[var(--color-brand)]">
                      {entry.rating}/5 sao · Đã mua hàng
                    </p>
                  )}
                  {entry.kind === 'QUESTION' && (
                    <p className="font-semibold">Câu hỏi</p>
                  )}
                  <p className="whitespace-pre-wrap break-words">
                    {entry.body}
                  </p>
                  {entry.reply && (
                    <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-[var(--color-brand-soft)] p-3">
                      <strong>Shop:</strong> {entry.reply}
                    </p>
                  )}
                  {!slug && <button type="button" className="min-h-11 text-sm underline" onClick={() => {
                    setThread(entry.threadId ?? entry.id);
                    document.getElementById('noi-dung-ho-tro')?.focus();
                  }}>Viết tiếp trao đổi #{entry.threadId ?? entry.id}</button>}
                  {!entry.reply && !slug && (
                    <p className="mt-1 text-sm text-[var(--color-muted)]">
                      Đang chờ shop trả lời
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
