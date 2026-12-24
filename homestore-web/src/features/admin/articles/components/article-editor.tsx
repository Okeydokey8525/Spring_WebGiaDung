'use client';

import React, { useCallback } from 'react';
import Link from 'next/link';
import { LoadGate } from '@/features/admin/goods/components/load-gate';
import { focusRing, pageTitle } from '@/features/admin/goods/components/styles';
import { fetchArticle } from '../data/article-api';
import { ArticleForm } from './article-form';

export function ArticleEditor({ id }: { id: number }) {
  const load = useCallback(() => fetchArticle(id), [id]);

  return (
    <>
      <BackToArticles />
      <h1 className={pageTitle}>Sửa bài</h1>
      <div className="mt-5">
        <LoadGate load={load}>
          {(article) => <ArticleForm article={article} />}
        </LoadGate>
      </div>
    </>
  );
}

export function BackToArticles() {
  return (
    <Link
      href="/admin/articles"
      className={`inline-flex min-h-11 items-center rounded-[var(--radius-control)] font-medium underline ${focusRing}`}
    >
      Danh sách bài
    </Link>
  );
}
