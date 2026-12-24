'use client';

import React, { createContext, useContext } from 'react';

const OrderingContext = createContext(true);

/** Cho các nút mua nằm sâu trong trang biết shop có đang nhận đơn trên web không. */
export function OrderingProvider({
  isOpen,
  children,
}: {
  isOpen: boolean;
  children: React.ReactNode;
}) {
  return <OrderingContext value={isOpen}>{children}</OrderingContext>;
}

export const useOrderingOpen = () => useContext(OrderingContext);
