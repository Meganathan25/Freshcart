import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";

export interface CartItem {
  id: number;
  name: string;
  price: number;
  image?: string | null;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = "quickcart_cart";

// put in .env (recommended):
// VITE_API_BASE_URL=http://localhost/quickcart-api
const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.toString() ||
  "http://localhost/quickcart-api";

function normalizeImage(input: unknown): string | null {
  if (typeof input !== "string") return null;

  let u = input.trim();
  if (!u) return null;

  // already absolute
  if (/^(https?:)?\/\//i.test(u)) return u;

  // if it's just a filename like "campa.jpg", assume it's in /products/
  // adjust if your images are in /uploads/products/ instead
  if (!u.includes("/")) {
    u = `products/${u}`;
  }

  // make it absolute
  return `${API_BASE.replace(/\/$/, "")}/${u.replace(/^\//, "")}`;
}

function loadInitialCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((x: any) => {
        const imageRaw = x.image ?? x.image_url ?? x.imageUrl ?? null;

        return {
          id: Number(x.id),
          name: String(x.name ?? ""),
          price: Number(x.price ?? 0),
          image: normalizeImage(imageRaw),
          quantity: Math.max(1, Math.floor(Number(x.quantity ?? 1))),
        } as CartItem;
      })
      .filter((x: CartItem) => Number.isFinite(x.id) && x.id > 0);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadInitialCart());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addItem: CartContextValue["addItem"] = (item, quantity = 1) => {
    const q = Math.max(1, Math.floor(quantity));

    const img = normalizeImage(item.image);

    // Save BOTH keys for compatibility with old UI code
    const normalizedItem: any = {
      ...item,
      image: img,
      image_url: img,
    };

    setItems((prev) => {
      const existing = prev.find((p) => p.id === normalizedItem.id);
      if (existing) {
        return prev.map((p) =>
          p.id === normalizedItem.id ? { ...p, quantity: p.quantity + q } : p
        );
      }
      return [...prev, { ...normalizedItem, quantity: q }];
    });
  };

  const removeItem: CartContextValue["removeItem"] = (id) => {
    setItems((prev) => prev.filter((p) => p.id !== id));
  };

  const updateQuantity: CartContextValue["updateQuantity"] = (id, quantity) => {
    const q = Math.floor(quantity);
    if (q <= 0) {
      setItems((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    setItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, quantity: q } : p))
    );
  };

  const clearCart: CartContextValue["clearCart"] = () => setItems([]);

  const { totalItems, totalPrice } = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const item of items) {
      count += item.quantity;
      sum += item.quantity * item.price;
    }
    return { totalItems: count, totalPrice: sum };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}