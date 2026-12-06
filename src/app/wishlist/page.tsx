
"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";

type WishlistProduct = {
  id: number;
  brand?: string;
  name: string;
  price: number | string;
  image?: string;
  image_url?: string;
  quantity?: number;
  size?: string;
};

type CartProduct = {
  id: number;
  brand: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  size?: string;
};

const WISHLIST_KEY = "wogue-wishlist";
const CART_KEY = "wogue-cart";

function readWishlist(): WishlistProduct[] {
  try {
    const stored = localStorage.getItem(WISHLIST_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is WishlistProduct =>
        item !== null &&
        typeof item === "object" &&
        Number.isFinite(Number(item.id)) &&
        typeof item.name === "string"
    );
  } catch {
    return [];
  }
}

function formatPrice(price: number | string): string {
  const amount =
    typeof price === "number"
      ? price
      : Number(String(price).replace(/[₹,\s]/g, ""));

  return `₹${(
    Number.isFinite(amount) && amount >= 0 ? amount : 0
  ).toLocaleString("en-IN")}`;
}

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<WishlistProduct[]>([]);

  const loadWishlist = useCallback(() => {
    setWishlist(readWishlist());
  }, []);

  useEffect(() => {
    let isActive = true;

    queueMicrotask(() => {
      if (isActive) {
        loadWishlist();
      }
    });

    window.addEventListener("wogue-wishlist-updated", loadWishlist);
    window.addEventListener("storage", loadWishlist);

    return () => {
      isActive = false;
      window.removeEventListener("wogue-wishlist-updated", loadWishlist);
      window.removeEventListener("storage", loadWishlist);
    };
  }, [loadWishlist]);

  function removeFromWishlist(product: WishlistProduct) {
    const updated = wishlist.filter(
      (item) =>
        !(
          Number(item.id) === Number(product.id) &&
          (item.size || "") === (product.size || "")
        )
    );

    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      setWishlist(updated);
      window.dispatchEvent(new Event("wogue-wishlist-updated"));
    } catch (error) {
      console.error("Failed to update wishlist:", error);
    }
  }

  function addToCart(product: WishlistProduct) {
    try {
      const stored = localStorage.getItem(CART_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      const cart: CartProduct[] = Array.isArray(parsed) ? parsed : [];

      const existingIndex = cart.findIndex(
        (item) =>
          Number(item.id) === Number(product.id) &&
          (item.size || "") === (product.size || "")
      );

      let updatedCart: CartProduct[];

      if (existingIndex >= 0) {
        updatedCart = cart.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                quantity: (Number(item.quantity) || 0) + 1,
              }
            : item
        );
      } else {
        updatedCart = [
          ...cart,
          {
            id: Number(product.id),
            brand: product.brand || "WOGUE",
            name: product.name,
            price: Math.max(0, Number(product.price) || 0),
            image: product.image || product.image_url || "",
            quantity: 1,
            ...(product.size ? { size: product.size } : {}),
          },
        ];
      }

      localStorage.setItem(CART_KEY, JSON.stringify(updatedCart));
      window.dispatchEvent(new Event("wogue-cart-updated"));
    } catch (error) {
      console.error("Failed to add product to cart:", error);
    }
  }

  return (
    <main className="min-h-screen bg-white px-4 py-7 text-[#111111] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9 lg:px-10">
        <section className="mb-8 border-b border-[#E5DED4] pb-6 md:mb-10">
          <h1 className="font-serif text-3xl md:text-4xl">
            My Wishlist
          </h1>

          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.24em] text-[#6B665F]">
            Your Selection
          </p>
        </section>
        
        {wishlist.length === 0 ? (
          <div className="flex min-h-[360px] flex-col items-center justify-center px-4 text-center">
            <Heart
              size={42}
              strokeWidth={1}
              className="mb-4 text-[#B89152]"
            />

            <h2 className="font-serif text-xl sm:text-2xl">
              Your wishlist is waiting
            </h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-[#81796F]">
              Save your favourite pieces by tapping the heart on any
              product. They will appear here.
            </p>

            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#111111] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B89152]"
            >
              <ShoppingBag size={15} />
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {wishlist.map((product, index) => (
              <article
                key={`${product.id}-${product.size || ""}-${index}`}
                className="group min-w-0 overflow-hidden border border-[#E5DED4] bg-white transition-all duration-300 hover:border-[#B89152]/60 hover:shadow-[0_6px_20px_rgba(17,17,17,0.06)]"
              >
                <div className="relative overflow-hidden bg-wogue-white">
                  <Link
                    href={`/product/${product.id}`}
                    aria-label={`View ${product.name}`}
                    className="block"
                  >
                    <div className="relative aspect-[3/4] overflow-hidden">
                      {product.image || product.image_url ? (
                        <Image
                          src={product.image || product.image_url || ""}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
                          className="object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#81796F]">
                          Image unavailable
                        </div>
                      )}
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors hover:text-[#B89152]"
                  >
                    <Heart
                      size={18}
                      className="fill-[#B89152] text-[#B89152]"
                    />
                  </button>
                </div>

                <div className="px-3 pb-3 pt-3">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#9B7544]">
                    {product.brand || "WOGUE"}
                  </p>

                  <Link
                    href={`/product/${product.id}`}
                    title={product.name}
                    className="mt-1 block truncate text-[13px] font-medium hover:text-[#9B7544]"
                  >
                    {product.name}
                  </Link>

                  <p className="mt-1.5 text-sm font-semibold">
                    {formatPrice(product.price)}
                  </p>

                  {product.size && (
                    <p className="mt-1 text-[11px] text-[#81796F]">
                      Size: {product.size}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    className="mt-3 mx-auto flex w-full items-center justify-center gap-2 rounded-md border border-[#111111] bg-[#111111] px-2 py-2.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-white transition-all duration-200 hover:border-[#B89152] hover:bg-[#c8a46a] hover:text-[#111111] active:scale-[0.98] disabled:cursor-not-allowed disabled:border-[#D9D3CB] disabled:bg-[#F5F3F0] disabled:text-[#81796F] sm:text-[10px]"                  >
                    <ShoppingBag size={13} />
                    Add to Bag
                  </button>

                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product)}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 py-1 text-[10px] text-[#81796F] transition-colors hover:text-[#9B7544]"
                  >
                    <Trash2 size={12} />
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
