import 'server-only';

import { cache } from 'react';
import type { PublishedPolicy } from '../model/shop-policies';

const apiOrigin = (process.env.HOMESTORE_API_ORIGIN ?? 'http://localhost:18080').replace(/\/+$/, '');

export const fetchPublicPolicies = cache(async (): Promise<PublishedPolicy[]> => {
  try {
    const response = await fetch(`${apiOrigin}/api/v1/shop/policies`, { cache: 'no-store' });
    return response.ok ? (await response.json()) as PublishedPolicy[] : [];
  } catch {
    return [];
  }
});
