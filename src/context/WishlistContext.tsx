"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  wishlistIds: string[];
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  wishlistCount: number;
  isInitialized: boolean;
}

const WishlistContext = createContext<WishlistContextType>({
  wishlistIds: [],
  isInWishlist: () => false,
  toggleWishlist: () => {},
  removeFromWishlist: () => {},
  wishlistCount: 0,
  isInitialized: false,
});

const STORAGE_KEY = 'bbetter_wishlist';

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setWishlistIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
    } catch {
      // ignore malformed storage
    }
    setIsInitialized(true);
  }, []);

  // Merge with server wishlist when user logs in
  useEffect(() => {
    if (!user || !isInitialized) return;
    fetch('/api/account', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        const serverIds: string[] = Array.isArray(data?.profile?.wishlist) ? data.profile.wishlist : [];
        if (serverIds.length > 0) {
          setWishlistIds(prev => Array.from(new Set([...prev, ...serverIds])));
        }
      })
      .catch(() => {});
  }, [user, isInitialized]);

  // Persist to localStorage + server when changed
  useEffect(() => {
    if (!isInitialized) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore quota errors
    }
    if (user) {
      fetch('/api/account', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ wishlist: wishlistIds }),
      }).catch(() => {});
    }
  }, [wishlistIds, isInitialized, user]);

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  }, []);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistIds(prev => prev.filter(id => id !== productId));
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        wishlistCount: wishlistIds.length,
        isInitialized,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
