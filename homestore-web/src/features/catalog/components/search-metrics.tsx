'use client';

import { useEffect } from 'react';
import { recordResults } from '../data/search-metrics';

export function SearchMetrics({ term, slugs, found, count }: { term: string; slugs: string[]; found: boolean; count: boolean }) {
  useEffect(() => {
    recordResults(term, slugs, found, count);
  }, [term, slugs, found, count]);
  return null;
}
