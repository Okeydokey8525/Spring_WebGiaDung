import React from 'react';
import Link from 'next/link';
import { shortDate } from '@/lib/format-date';
import { pictureAt } from '@/lib/picture-size';
import { type ArticleSummary, TOPICS } from '../model/article';

/** Mỗi bài một dòng: ảnh bên trái, chữ bên phải. Bài không có ảnh thì chữ dùng hết chỗ. */
export function ArticleRows({
  articles,
  headingLevel: Heading = 'h2',
}: {
  articles: ArticleSummary[];
  headingLevel?: 'h2' | 'h3';
}) {
  return (
    <ul className="mt-1">
      {articles.map((article) => (
        <li
          key={article.slug}
          className="border-b-2 border-[var(--color-brand-soft)] py-4 lg:py-5"
        >
          <Link
            href={`/news/${article.slug}`}
            className="group flex gap-3.5 rounded-[var(--radius-control)] focus:outline-none focus-visible:ring-3 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-4 lg:gap-5"
          >
            {article.coverImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pictureAt(article.coverImageUrl, 600)}
                alt=""
                width={600}
                height={450}
                loading="lazy"
                className="aspect-[4/3] w-32 shrink-0 self-start rounded-[var(--radius-surface)] bg-[var(--color-brand-soft)] object-cover sm:aspect-video sm:w-60"
              />
            )}
            <div className="min-w-0">
              <Heading className="line-clamp-3 break-words text-lg font-bold leading-snug text-[var(--color-brand)] group-hover:underline lg:text-[21px]">
                {article.title}
              </Heading>
              <p className="mt-1.5 hidden break-words sm:line-clamp-2">
                {article.summary}
              </p>
              <p className="mt-1.5 text-[15px] text-[var(--color-muted)]">
                {TOPICS[article.topic]}, {shortDate(article.publishedOn)}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
