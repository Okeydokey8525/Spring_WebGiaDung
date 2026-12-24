import React from 'react';
import { pictureAt } from '@/lib/picture-size';
import { paragraphsOf, readBody } from '../model/article';

/** Nội dung bài: chữ và ảnh theo đúng thứ tự chủ shop đã xếp. */
export function ArticleText({ body }: { body: string }) {
  return (
    <div className="mt-5 grid gap-4 text-lg leading-relaxed">
      {readBody(body).map((part, index) =>
        'url' in part ? (
          <figure key={index} className="my-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pictureAt(part.url, 1200)}
              srcSet={`${pictureAt(part.url, 600)} 600w, ${pictureAt(part.url, 1200)} 1200w`}
              sizes="(min-width: 700px) 680px, 100vw"
              alt={part.caption}
              loading="lazy"
              className="max-h-[80vh] max-w-full rounded-[var(--radius-surface)]"
            />
            {part.caption && (
              <figcaption className="mt-1.5 break-words text-base text-[var(--color-muted)]">
                {part.caption}
              </figcaption>
            )}
          </figure>
        ) : (
          paragraphsOf(part.text).map((paragraph, line) => (
            <p
              key={`${index}-${line}`}
              className="whitespace-pre-line break-words"
            >
              {paragraph}
            </p>
          ))
        )
      )}
    </div>
  );
}
