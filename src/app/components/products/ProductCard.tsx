
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import type { Product } from "@/lib/products";

type ProductCardProps = {
  product: Product;
};

const WISHLIST_KEY = "wogue-wishlist";

function getItemId(item: unknown): number | null {
  if (typeof item === "number" && Number.isFinite(item)) {
    return item;
  }

  if (item && typeof item === "object" && "id" in item) {
    const id = Number(item.id);
    return Number.isFinite(id) ? id : null;
  }

  return null;
}

export default function ProductCard({ product }: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    function syncWishlist() {
      try {
        const stored = localStorage.getItem(WISHLIST_KEY);
        const parsed: unknown = stored ? JSON.parse(stored) : [];
        const items: unknown[] = Array.isArray(parsed) ? parsed : [];

        setIsWishlisted(
          items.some((item) => getItemId(item) === Number(product.id))
        );
      } catch {
        setIsWishlisted(false);
      }
    }

    syncWishlist();

    window.addEventListener("storage", syncWishlist);
    window.addEventListener("wogue-wishlist-updated", syncWishlist);

    return () => {
      window.removeEventListener("storage", syncWishlist);
      window.removeEventListener("wogue-wishlist-updated", syncWishlist);
    };
  }, [product.id]);

  function toggleWishlist() {
    try {
      const stored = localStorage.getItem(WISHLIST_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      const items: unknown[] = Array.isArray(parsed) ? parsed : [];

      const alreadySaved = items.some(
        (item) => getItemId(item) === Number(product.id)
      );

      const remainingItems = items.filter(
        (item) => getItemId(item) !== Number(product.id)
      );

      const updated = alreadySaved
        ? remainingItems
        : [
            ...remainingItems,
            {
              id: Number(product.id),
              brand: "WOGUE",
              name: product.name,
              price: Number(product.price),
              image: product.image_url || "",
              quantity: 1,
            },
          ];

      localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      setIsWishlisted(!alreadySaved);
      window.dispatchEvent(new Event("wogue-wishlist-updated"));
    } catch (error) {
      console.error("Failed to update wishlist:", error);
    }
  }

  const ratingValue = Number(product.rating);
  const hasRating =
    product.rating != null &&
    Number.isFinite(ratingValue) &&
    ratingValue > 0 &&
    ratingValue <= 5;

  const reviewCount = Number(product.reviews);
  const hasReviews =
    product.reviews != null &&
    Number.isFinite(reviewCount) &&
    reviewCount >= 0;

  return (
    <article className="group min-w-0 overflow-hidden rounded-lg border border-[#E5DED4] bg-white transition-all duration-300 hover:border-[#B89152]/60 hover:shadow-[0_6px_20px_rgba(17,17,17,0.06)]">
      {/* Product image */}
      <div className="relative overflow-hidden bg-wogue-white">
        <Link
          href={`/product/${product.id}`}
          aria-label={`View ${product.name}`}
          className="block"
        >
          <div className="relative aspect-[4/5] overflow-hidden">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-contain object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[10px] text-[#81796F]">
                Image unavailable
              </div>
            )}
          </div>
        </Link>

        {/* Wishlist */}
        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={
            isWishlisted ? "Remove from wishlist" : "Add to wishlist"
          }
          aria-pressed={isWishlisted}
          className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition duration-200 hover:scale-105 hover:bg-white"
        >
          <Heart
            size={16}
            strokeWidth={1.6}
            className={
              isWishlisted
                ? "fill-[#B89152] text-[#B89152]"
                : "text-[#9B7544] transition-colors hover:text-[#B89152]"
            }
          />
        </button>
      </div>

      {/* Product details */}
      <div className="px-2 pb-3 pt-2">
        <p className="text-[8px] font-semibold uppercase tracking-[0.14em] text-[#9B7544]">
          WOGUE
        </p>

        <Link
          href={`/product/${product.id}`}
          title={product.name}
          className="mt-1 block truncate text-[11px] font-medium text-[#111111] transition-colors hover:text-[#9B7544] sm:text-xs"
        >
          {product.name}
        </Link>

        {/* Price */}
        <p className="mt-2 text-sm font-semibold text-[#111111]">
          ₹{Number(product.price).toLocaleString("en-IN")}
        </p>

        {/* Star rating and review count */}
        <div
          className="mt-1 flex min-h-4 items-center gap-1"
          aria-label={
            hasRating
              ? `Rated ${ratingValue.toFixed(1)} out of 5${
                  hasReviews ? ` from ${reviewCount} reviews` : ""
                }`
              : "No ratings yet"
          }
        >
          {hasRating ? (
            <>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    size={11}
                    strokeWidth={1.5}
                    className={
                      index < Math.round(ratingValue)
                        ? "fill-[#B89152] text-[#B89152]"
                        : "text-[#D9D3CB]"
                    }
                  />
                ))}
              </div>

              <span className="text-[10px] font-medium text-[#111111]">
                {ratingValue.toFixed(1)}
              </span>

              {hasReviews && (
                <span className="text-[9px] text-[#81796F]">
                  ({reviewCount.toLocaleString("en-IN")})
                </span>
              )}
            </>
          ) : (
            <span className="text-[9px] text-[#81796F]">
              No reviews yet
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
