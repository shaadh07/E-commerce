
"use client";

import { useCallback, useEffect, useState } from "react";
import CartDeliveryLocation from "@/app/components/layout/CartDeliveryLocation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

type CartItem = {
  id: number;
  brand?: string;
  name: string;
  price: string | number;
  image: string;
  quantity: number;
  size?: string;
};

type WishlistItem = {
  id: number;
  brand?: string;
  name: string;
  price: string | number;
  image: string;
  quantity?: number;
  size?: string;
};

const CART_KEY = "wogue-cart";
const WISHLIST_KEY = "wogue-wishlist";

function getPrice(price: string | number): number {
  if (typeof price === "number") {
    return Number.isFinite(price) ? Math.max(0, price) : 0;
  }

  return Number(String(price ?? "").replace(/[₹,\s]/g, "")) || 0;
}

function formatPrice(price: number): string {
  return `₹${price.toLocaleString("en-IN")}`;
}

function getQuantity(quantity: number): number {
  const parsed = Number(quantity);
  return Number.isFinite(parsed) ? Math.max(1, Math.floor(parsed)) : 1;
}

function isCartItem(item: unknown): item is CartItem {
  if (item === null || typeof item !== "object") return false;

  const value = item as Record<string, unknown>;

  return (
    typeof value.id === "number" &&
    Number.isFinite(value.id) &&
    typeof value.name === "string" &&
    (typeof value.price === "number" ||
      typeof value.price === "string") &&
    typeof value.image === "string"
  );
}

function readWishlist(): WishlistItem[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(WISHLIST_KEY) || "[]"
    );

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is WishlistItem =>
        item !== null &&
        typeof item === "object" &&
        Number.isFinite(Number(item.id)) &&
        typeof item.name === "string"
    );
  } catch {
    return [];
  }
}

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const loadCart = useCallback(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);

      if (!savedCart) {
        setCart([]);
        return;
      }

      const parsed: unknown = JSON.parse(savedCart);

      if (!Array.isArray(parsed)) {
        setCart([]);
        return;
      }

      const validItems = parsed.filter(isCartItem).map((item) => ({
        ...item,
        quantity: getQuantity(item.quantity),
        brand: item.brand || "WOGUE",
        size: typeof item.size === "string" ? item.size : undefined,
      }));

      setCart(validItems);
    } catch (error) {
      console.error("Could not load cart:", error);
      setCart([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    queueMicrotask(() => {
      if (isActive) {
        loadCart();
      }
    });

    window.addEventListener("wogue-cart-updated", loadCart);
    window.addEventListener("storage", loadCart);

    return () => {
      isActive = false;
      window.removeEventListener("wogue-cart-updated", loadCart);
      window.removeEventListener("storage", loadCart);
    };
  }, [loadCart]);

  const saveCart = (updatedCart: CartItem[]) => {
    setCart(updatedCart);

    try {
      localStorage.setItem(CART_KEY, JSON.stringify(updatedCart));
      window.dispatchEvent(new Event("wogue-cart-updated"));
    } catch (error) {
      console.error("Could not save cart:", error);
    }
  };

  const updateQuantity = (itemToUpdate: CartItem, change: number) => {
    const updatedCart = cart.map((item) => {
      const isSameItem =
        item.id === itemToUpdate.id && item.size === itemToUpdate.size;

      if (!isSameItem) return item;

      return {
        ...item,
        quantity: Math.max(1, getQuantity(item.quantity) + change),
      };
    });

    saveCart(updatedCart);
  };

  const removeFromCart = (itemToRemove: CartItem) => {
    const updatedCart = cart.filter(
      (item) =>
        !(
          item.id === itemToRemove.id &&
          item.size === itemToRemove.size
        )
    );

    saveCart(updatedCart);
  };

  const moveToWishlist = (itemToMove: CartItem) => {
    const wishlist = readWishlist();

    const alreadySaved = wishlist.some(
      (product) =>
        Number(product.id) === itemToMove.id &&
        product.size === itemToMove.size
    );

    if (!alreadySaved) {
      const updatedWishlist: WishlistItem[] = [
        ...wishlist,
        {
          id: itemToMove.id,
          brand: itemToMove.brand || "WOGUE",
          name: itemToMove.name,
          price: itemToMove.price,
          image: itemToMove.image,
          quantity: itemToMove.quantity,
          size: itemToMove.size,
        },
      ];

      try {
        localStorage.setItem(
          WISHLIST_KEY,
          JSON.stringify(updatedWishlist)
        );
      } catch (error) {
        console.error("Could not save wishlist:", error);
        return;
      }
    }

    removeFromCart(itemToMove);
    window.dispatchEvent(new Event("wogue-wishlist-updated"));
  };

  const itemCount = cart.reduce(
    (total, item) => total + getQuantity(item.quantity),
    0
  );

  const subtotal = cart.reduce(
    (total, item) =>
      total + getPrice(item.price) * getQuantity(item.quantity),
    0
  );

  // Free shipping on orders of ₹999 or more.
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 99;
  const total = subtotal + shipping;

  if (!isLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <p className="text-sm text-[#777168]">Loading your bag...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-[#1A1A1A]">
      <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9 lg:px-10">
        <section className="mb-8 flex items-center justify-between gap-4 border-b border-[#E5DED4] pb-6 md:mb-10">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl">
              Your Bag
            </h1>
            <p className="mt-2 text-sm text-[#777168]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>
          

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium transition-colors hover:text-[#A17B3E] sm:text-sm"
          >
            Continue Shopping
            <ArrowRight size={16} />
          </Link>
        </section>

        {cart.length > 0 && <CartDeliveryLocation />}

        {cart.length === 0 ? (
          <section className="flex min-h-[350px] flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#E5DED4] bg-white">
              <ShoppingBag
                size={25}
                strokeWidth={1.4}
                className="text-[#B89152]"
              />
            </div>

            <h2 className="mt-5 font-serif text-2xl md:text-3xl">
              Your bag is empty
            </h2>

            <p className="mt-3 max-w-sm text-sm leading-6 text-[#777168]">
              Discover pieces you love and add them to your bag.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex items-center gap-3 rounded-[4px] bg-[#111111] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] text-white transition-colors hover:bg-[#B89152] hover:text-[#111111]"
            >
              CONTINUE SHOPPING
              <ArrowRight size={15} />
            </Link>
          </section>
        ) : (
          <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 xl:gap-12">
            <section className="min-w-0">
              <div className="mb-4 flex items-center justify-between border-b border-[#DCD4C9] pb-4">
                <h2 className="font-serif text-2xl">Bag Items</h2>
                <span className="text-sm text-[#777168]">
                  {cart.length}{" "}
                  {cart.length === 1 ? "product" : "products"}
                </span>
              </div>

              <div>
                {cart.map((item, index) => {
                  const lineTotal =
                    getPrice(item.price) * getQuantity(item.quantity);

                  return (
                    <article
                      key={`${item.id}-${item.size ?? "no-size"}-${index}`}
                      className="flex gap-4 border-b border-[#E5DED4] py-5 sm:gap-5"
                    >
                      <Link
                        href={`/product/${item.id}`}
                        aria-label={`View ${item.name}`}
                        className="relative h-[140px] w-[100px] shrink-0 overflow-hidden bg-[#F0ECE5] sm:h-[160px] sm:w-[120px]"
                      >
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            sizes="(max-width: 640px) 100px, 120px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-[#777168]">
                            WOGUE
                          </div>
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium uppercase tracking-[0.17em] text-[#8A8277]">
                            {item.brand || "WOGUE"}
                          </p>

                          <Link
                            href={`/product/${item.id}`}
                            className="mt-1 block text-sm font-medium leading-5 transition-colors hover:text-[#A17B3E] sm:text-base"
                          >
                            {item.name}
                          </Link>

                          {item.size && (
                            <p className="mt-2 text-xs text-[#777168]">
                              Size: {item.size}
                            </p>
                          )}

                          <p className="mt-2 text-sm font-semibold">
                            {formatPrice(getPrice(item.price))}
                          </p>

                          <p className="mt-1 text-xs text-[#777168] sm:hidden">
                            Item total: {formatPrice(lineTotal)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                          <div className="flex h-9 items-center border border-[#DCD4C9] bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => updateQuantity(item, -1)}
                              className="flex h-full w-8 items-center justify-center hover:bg-[#F0ECE5]"
                            >
                              <Minus size={13} />
                            </button>

                            <span className="flex h-full min-w-9 items-center justify-center border-x border-[#DCD4C9] px-2 text-sm">
                              {getQuantity(item.quantity)}
                            </span>

                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => updateQuantity(item, 1)}
                              className="flex h-full w-8 items-center justify-center hover:bg-[#F0ECE5]"
                            >
                              <Plus size={13} />
                            </button>
                          </div>

                          <p className="hidden text-sm font-medium sm:block">
                            {formatPrice(lineTotal)}
                          </p>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => moveToWishlist(item)}
                              className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#111111] px-4 py-3 text-[10px] font-medium tracking-[0.04em] text-white transition-colors hover:bg-[#B89152] hover:text-[#111111] sm:text-xs"
                            >
                              MOVE TO WISHLIST
                            </button>

                            <button
                              type="button"
                              onClick={() => removeFromCart(item)}
                              className="rounded-[4px] bg-[#111111] px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-[#B89152] hover:text-[#111111]"
                            >
                              REMOVE
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <aside className="h-fit border border-[#E5DED4] bg-[#FAF7F2] p-5 sm:p-7">
              <h2 className="font-serif text-2xl">Order Summary</h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#777168]">
                    Subtotal ({itemCount}{" "}
                    {itemCount === 1 ? "item" : "items"})
                  </span>
                  <span className="font-medium">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-4">
                  <span className="text-[#777168]">Shipping</span>
                  <span className="font-medium">
                    {shipping === 0 ? "FREE" : formatPrice(shipping)}
                  </span>
                </div>

                {subtotal > 0 && subtotal < 999 && (
                  <p className="text-xs leading-5 text-[#777168]">
                    Add {formatPrice(999 - subtotal)} more to qualify
                    for free shipping.
                  </p>
                )}

                <div className="border-t border-[#E5DED4] pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-medium">Total</span>
                    <span className="text-xl font-medium">
                      {formatPrice(total)}
                    </span>
                  </div>

                  <p className="mt-2 text-right text-[11px] text-[#777168]">
                    Shipping and applicable taxes confirmed at checkout.
                  </p>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 flex min-h-14 w-full items-center justify-center gap-3 rounded-[4px] bg-[#111111] px-4 py-4 text-center text-[11px] font-semibold tracking-[0.13em] text-white transition-colors hover:bg-[#B89152] hover:text-[#111111]"
              >
                <ShoppingBag size={16} strokeWidth={1.6} />
                PROCEED TO CHECKOUT
              </Link>

              <div className="mt-6 space-y-4 border-t border-[#E5DED4] pt-5">
                <div className="flex items-center gap-3 text-xs text-[#777168]">
                  <Truck size={20} strokeWidth={1.4} />
                  <span>Free shipping on orders above ₹999</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#777168]">
                  <RotateCcw size={19} strokeWidth={1.4} />
                  <span>Check our return policy before ordering</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-[#777168]">
                  <ShieldCheck size={20} strokeWidth={1.4} />
                  <span>Secure checkout</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
