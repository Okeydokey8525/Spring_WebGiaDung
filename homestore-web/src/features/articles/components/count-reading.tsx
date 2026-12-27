'use client';

import { useEffect } from 'react';
import { countView } from '@/lib/count-view';

/** Mở bài là tính một lượt đọc. Không vẽ gì. */
export function CountReading({ slug }: { slug: string }) {
  useEffect(() => {
    countView('articles', slug);
  }, [slug]);
  return null;
}
