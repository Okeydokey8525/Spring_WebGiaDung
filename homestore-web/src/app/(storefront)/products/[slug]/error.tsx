'use client';

import React from 'react';
import { CatalogError } from '@/features/catalog/components/catalog-error';

export default function ProductError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <CatalogError title="Chưa tải được món này" error={error} onRetry={retry} />
  );
}
