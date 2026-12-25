import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { findProduct } from '../Data/products';

export const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const STORAGE_KEY = 'crochet-cart';
export const MAX_QUANTITY = 10;

// The cart is a list of { id, size, quantity }. The same piece in two sizes
// is two lines. Prices are never stored, so they can't go stale.
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved.filter(({ id, size, quantity }) =>
      findProduct(id)?.sizes.includes(size) &&
      Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY);
  } catch {
    return [];
  }
}

const isLine = (id, size) => (line) => line.id === id && line.size === size;

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(loadCart);
  // undefined while we ask the server, null when signed out
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage can be blocked or full. The cart still works until reload.
    }
  }, [cart]);

  useEffect(() => {
    api('/me').then((data) => setUser(data.user), () => setUser(null));
  }, []);

  const value = useMemo(() => {
    const lines = cart.map((line) => ({ ...line, product: findProduct(line.id) }));
    return {
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      total: lines.reduce((sum, line) => sum + line.quantity * line.product.price, 0),

      addToCart: (id, size, quantity = 1) => setCart((current) => {
        const existing = current.find(isLine(id, size));
        if (!existing) return [...current, { id, size, quantity }];
        const combined = Math.min(existing.quantity + quantity, MAX_QUANTITY);
        return current.map((line) => (line === existing ? { ...line, quantity: combined } : line));
      }),
      setQuantity: (id, size, quantity) => setCart((current) =>
        current.map((line) => (isLine(id, size)(line) ? { ...line, quantity } : line))),
      removeFromCart: (id, size) => setCart((current) =>
        current.filter((line) => !isLine(id, size)(line))),
      clearCart: () => setCart([]),

      user,
      setUser,
    };
  }, [cart, user]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
