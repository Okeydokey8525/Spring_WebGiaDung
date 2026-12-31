'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import {
  focusRing,
  outlineButton,
} from '@/features/admin/goods/components/styles';
import { TOPICS } from '@/features/articles/model/article';
import { dayName } from '@/lib/format-date';
import { fetchArticles } from '../data/article-api';

export function ArticleList() {
  const [page, setPage] = useState(0);
  const load = useCallback(() => fetchArticles(page), [page]);

  return (
    <LoadGate key={page} load={load}>
      {({ items, totalPages }) =>
        items.length === 0 ? (
          <p className="py-6 text-lg">
            Chưa có bài nào. Viết mẹo dùng đồ, báo hàng mới về, khách đọc xong
            bấm mua ngay dưới bài.
          </p>
        ) : (
          <div className="mt-5 max-w-3xl">
            <ul>
              {items.map((article) => (
                <li
                  key={article.id}
                  className="border-b-2 border-[var(--color-brand-soft)] py-3"
                >
                  <Link
                    href={`/admin/articles/${article.id}`}
                    className={`block rounded-[var(--radius-control)] ${focusRing}`}
                  >
                    <span className="block break-words text-lg font-bold leading-snug">
                      {article.title}
                    </span>
                    <span className="block">
                      {TOPICS[article.topic]},{' '}
                      {article.hidden ? 'đang ẩn' : `${article.isWaiting ? 'hẹn đăng' : 'đã đăng'} ${dayName(article.publishedOn)}`}
                    </span>
                    {article.tags.length > 0 && (
                      <span className="block break-words text-[15px] text-[var(--color-muted)]">
                        {article.tags.map((tag) => `#${tag}`).join('  ')}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <div className="mt-5 flex items-center gap-3">
                {page > 0 && (
                  <button
                    type="button"
                    onClick={() => setPage(page - 1)}
                    className={outlineButton}
                  >
                    Mới hơn
                  </button>
                )}
                {page + 1 < totalPages && (
                  <button
                    type="button"
                    onClick={() => setPage(page + 1)}
                    className={outlineButton}
                  >
                    Cũ hơn
                  </button>
                )}
                <p>
                  Trang {page + 1}/{totalPages}
                </p>
              </div>
            )}
          </div>
        )
      }
    </LoadGate>
  );
}
