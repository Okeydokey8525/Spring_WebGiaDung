'use client';

import React from 'react';
import { CatalogError } from '@/features/catalog/components/catalog-error';

export default function ProductsError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <CatalogError
      title="Chưa tải được danh sách món"
      error={error}
      onRetry={retry}
    />
  );
}
