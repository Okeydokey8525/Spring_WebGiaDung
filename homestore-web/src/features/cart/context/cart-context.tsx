'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Cart } from '../model/cart';
import { recordSearchAdd } from '@/features/catalog/data/search-metrics';
import * as cartApi from '../data/cart-api';

interface CartContextType {
  cart: Cart | null;
  itemCount: number;
  subtotal: number;
  isLoading: boolean;
  error: string | null;
  addToCart: (variantId: number, quantity?: number) => Promise<void>;
  updateItem: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCart = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await cartApi.fetchCart();
      setCart(data);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tải giỏ hàng');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (variantId: number, quantity: number = 1) => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedCart = await cartApi.addToCart({ variantId, quantity });
      setCart(updatedCart);
      const added = updatedCart.items.find((item) => item.variantId === variantId);
      if (added) recordSearchAdd(added.productSlug);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi thêm vào giỏ hàng';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateItem = async (itemId: number, quantity: number) => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedCart = await cartApi.updateCartItem(itemId, { quantity });
      setCart(updatedCart);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi cập nhật giỏ hàng';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const removeItem = async (itemId: number) => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedCart = await cartApi.removeCartItem(itemId);
      setCart(updatedCart);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi xóa sản phẩm';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const clearCart = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const updatedCart = await cartApi.clearCart();
      setCart(updatedCart);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi dọn giỏ hàng';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const itemCount = cart?.itemCount ?? 0;
  const subtotal = cart?.subtotal ?? 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        itemCount,
        subtotal,
        isLoading,
        error,
        addToCart,
        updateItem,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
