'use client';

import React from 'react';
import { fetchChoices, type GoodsChoice } from '../data/goods-api';
import { LoadGate } from './load-gate';

interface Choices {
  categories: GoodsChoice[];
  brands: GoodsChoice[];
}

/** Có đủ danh mục và hãng rồi mới hiện biểu mẫu. */
export function ChoicesGate({
  children,
}: {
  children: (choices: Choices) => React.ReactNode;
}) {
  return <LoadGate load={fetchChoices}>{children}</LoadGate>;
}
