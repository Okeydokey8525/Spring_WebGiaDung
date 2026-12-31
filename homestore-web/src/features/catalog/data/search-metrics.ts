import { getCsrfToken } from '@/lib/auth/client';

type Event = 'SEARCH' | 'NO_RESULTS' | 'OPEN' | 'ADD';
let lastSearch: { term: string; at: number } | null = null;
const matches = new Map<string, { term: string; at: number }>();
const opened = new Map<string, string>();
const sent = new Map<string, number>();
const WINDOW = 15 * 60_000;

function record(term: string, event: Event, slug = '') {
  const now = Date.now();
  const key = [term, event, slug].join('|');
  if (term.length > 64 || now - (sent.get(key) ?? 0) < 30_000) return;
  if (sent.size >= 200) sent.clear();
  sent.set(key, now);
  void getCsrfToken().then((csrf) => fetch('/api/backend/v1/search/events', {
    method: 'POST', headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
    body: JSON.stringify({ term, event }), keepalive: true,
  })).catch(() => undefined);
}

export function recordResults(raw: string, slugs: string[], found: boolean, count = true) {
  const term = raw.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
  if (term.length < 2 || term.length > 64) return;
  const at = Date.now();
  if (!lastSearch || lastSearch.term !== term || at - lastSearch.at >= 30_000) {
    matches.clear();
    opened.clear();
    lastSearch = { term, at };
  }
  for (const slug of slugs) matches.set(slug, { term, at });
  while (matches.size > 300) matches.delete(matches.keys().next().value!);
  if (count) record(term, found ? 'SEARCH' : 'NO_RESULTS');
}

export function recordSearchOpen(slug: string) {
  const match = matches.get(slug);
  if (!match || Date.now() - match.at > WINDOW) return;
  opened.set(slug, match.term);
  record(match.term, 'OPEN', slug);
}

export function recordSearchAdd(slug: string) {
  const match = matches.get(slug);
  if (!match || Date.now() - match.at > WINDOW || opened.get(slug) !== match.term) return;
  record(match.term, 'ADD', slug);
}
