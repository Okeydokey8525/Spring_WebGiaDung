import React from 'react';
import Link from 'next/link';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import { type ArticleSummary, TOPICS } from '../model/article';

/** Danh sách bài: có ảnh thì ảnh đứng trước, không ảnh thì chữ dùng hết chỗ. */
export function ArticleCards({
  articles,
  headingLevel: Heading = 'h3',
}: {
  articles: ArticleSummary[];
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <li key={article.slug} className="min-w-0">
          <Link
            href={`/news/${article.slug}`}
            className="group block rounded-[var(--radius-control)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-4"
          >
            {article.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pictureAt(article.coverImageUrl, 600)}
                alt=""
                width={600}
                height={338}
                loading="lazy"
                className="mb-3 aspect-video w-full rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] object-cover"
              />
            )}
            <Heading className="text-balance break-words text-xl font-bold leading-snug text-[var(--color-brand)] group-hover:underline">
              {article.title}
            </Heading>
            <p className="mt-1.5 break-words">{article.summary}</p>
            <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
              {TOPICS[article.topic]}, {shortDate(article.publishedOn)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
