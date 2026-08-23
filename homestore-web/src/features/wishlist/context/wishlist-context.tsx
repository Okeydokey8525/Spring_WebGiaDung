'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { WishlistItem } from '../model/wishlist';

interface WishlistContextType {
  items: WishlistItem[];
  itemCount: number;
  isInWishlist: (id: number | string) => boolean;
  toggleWishlist: (item: WishlistItem) => void;
  addToWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (id: number | string) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const STORAGE_KEY = 'homestore_wishlist_items';

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setItems(JSON.parse(stored));
      }
    } catch {
      // Ignore parse errors
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const saveItems = useCallback((newItems: WishlistItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const isInWishlist = useCallback(
    (id: number | string) => {
      return items.some((item) => String(item.id) === String(id) || item.slug === String(id));
    },
    [items]
  );

  const addToWishlist = useCallback(
    (item: WishlistItem) => {
      if (!isInWishlist(item.id)) {
        saveItems([...items, item]);
      }
    },
    [items, isInWishlist, saveItems]
  );

  const removeFromWishlist = useCallback(
    (id: number | string) => {
      saveItems(items.filter((item) => String(item.id) !== String(id) && item.slug !== String(id)));
    },
    [items, saveItems]
  );

  const toggleWishlist = useCallback(
    (item: WishlistItem) => {
      if (isInWishlist(item.id)) {
        removeFromWishlist(item.id);
      } else {
        addToWishlist(item);
      }
    },
    [isInWishlist, removeFromWishlist, addToWishlist]
  );

  const clearWishlist = useCallback(() => {
    saveItems([]);
  }, [saveItems]);

  return (
    <WishlistContext.Provider
      value={{
        items: isLoaded ? items : [],
        itemCount: isLoaded ? items.length : 0,
        isInWishlist,
        toggleWishlist,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
