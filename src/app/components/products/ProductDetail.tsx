"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import ProductReviews from "@/app/components/products/ProductReviews";
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ChevronDown,
  Truck,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { Product } from "@/lib/products";

type WishlistItem = {
  id: number;
  brand: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

type CartItem = WishlistItem & {
  size?: string;
};

type ProductDetailProps = {
  product: Product;
};

const WISHLIST_KEY = "wogue-wishlist";
const CART_KEY = "wogue-cart";

function getItemId(item: unknown): number | null {
  if (typeof item === "number") return item;

  if (typeof item === "object" && item !== null && "id" in item) {
    const id = Number(item.id);
    return Number.isFinite(id) ? id : null;
  }

  return null;
}

function readArray(key: string): unknown[] {
  try {
    const value = localStorage.getItem(key);
    const parsed: unknown = value ? JSON.parse(value) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProductDetail({ product }: ProductDetailProps) {
  const availableSizes = Array.isArray(product.sizes) ? product.sizes : [];
  const stock = Math.max(0, Number(product.stock) || 0);
  const price = Number(product.price) || 0;

  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [activeImage, setActiveImage] = useState(product.image_url || "");
  const [addedToBag, setAddedToBag] = useState(false);

  useEffect(() => {
    const syncWishlist = () => {
      const wishlist = readArray(WISHLIST_KEY);
      setIsWishlisted(
        wishlist.some((item) => getItemId(item) === product.id),
      );
    };

    syncWishlist();
    window.addEventListener("storage", syncWishlist);
    window.addEventListener("wogue-wishlist-updated", syncWishlist);

    return () => {
      window.removeEventListener("storage", syncWishlist);
      window.removeEventListener("wogue-wishlist-updated", syncWishlist);
    };
  }, [product.id]);

  function toggleWishlist() {
    const wishlist = readArray(WISHLIST_KEY);
    const alreadySaved = wishlist.some(
      (item) => getItemId(item) === product.id,
    );

    const updatedWishlist = alreadySaved
      ? wishlist.filter((item) => getItemId(item) !== product.id)
      : [
          ...wishlist,
          {
            id: product.id,
            brand: "WOGUE",
            name: product.name,
            price,
            image: product.image_url || "",
            quantity: 1,
          } satisfies WishlistItem,
        ];

    localStorage.setItem(WISHLIST_KEY, JSON.stringify(updatedWishlist));
    setIsWishlisted(!alreadySaved);
    window.dispatchEvent(new Event("wogue-wishlist-updated"));
  }

  function addToBag() {
    if (stock <= 0) return;

    if (availableSizes.length > 0 && !selectedSize) {
      window.alert("Please select a size first.");
      return;
    }

    const cart = readArray(CART_KEY).filter(
      (item): item is CartItem =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        "name" in item,
    );

    const existingIndex = cart.findIndex(
      (item) =>
        getItemId(item) === product.id && (item.size || "") === selectedSize,
    );

    let updatedCart: CartItem[];

    if (existingIndex !== -1) {
      updatedCart = cart.map((item, index) =>
        index !== existingIndex
          ? item
          : {
              ...item,
              quantity: Math.min(
                stock,
                (Number(item.quantity) || 0) + quantity,
              ),
            },
      );
    } else {
      updatedCart = [
        ...cart,
        {
          id: product.id,
          brand: "WOGUE",
          name: product.name,
          price,
          image: product.image_url || "",
          quantity,
          ...(selectedSize ? { size: selectedSize } : {}),
        },
      ];
    }

    localStorage.setItem(CART_KEY, JSON.stringify(updatedCart));
    setAddedToBag(true);
    window.dispatchEvent(new Event("wogue-cart-updated"));

    window.setTimeout(() => setAddedToBag(false), 2000);
  }

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);

  return (
    <main className="min-h-screen bg-white px-3 py-3 text-[#211e1a] sm:px-5 sm:py-5 lg:px-8">
      <div className="mx-auto max-w-[1400px]">
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-[#827b72]"
        >
          <Link href="/" className="transition hover:text-black">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/shop?gender=${product.gender}`}
            className="capitalize transition hover:text-black"
          >
            {product.gender}
          </Link>
          <span>/</span>
          <span className="max-w-[220px] truncate text-[#211e1a]">
            {product.name}
          </span>
        </nav>

        <div className="grid items-start gap-5 md:grid-cols-2 md:gap-14 lg:gap-30">
          <section aria-label="Product images">
            <div className="relative overflow-hidden bg-[#f7f4ef]">
              <div className="relative aspect-[3/4] w-full">
                {activeImage ? (
                  <Image
                    src={activeImage}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-contain p-1"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[#827b72]">
                    Image unavailable
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleWishlist}
                aria-label={
                  isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                }
                aria-pressed={isWishlisted}
                className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-[#e5ded4] bg-white transition hover:bg-[#fdf8ef]"
              >
                <Heart
                  size={17}
                  strokeWidth={1.6}
                  className={
                    isWishlisted
                      ? "fill-[#b89152] text-[#b89152]"
                      : "text-[#211e1a]"
                  }
                />
              </button>

              <span className="absolute bottom-2 left-2 bg-white/90 px-2 py-1 text-[9px] tracking-[0.15em] text-[#514a42]">
                WOGUE
              </span>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setActiveImage(product.image_url || "")}
                aria-label="View main product image"
                aria-pressed={activeImage === product.image_url}
                className={`overflow-hidden border ${
                  activeImage === product.image_url
                    ? "border-[#b89152]"
                    : "border-transparent"
                } bg-[#f7f4ef]`}
              >
                <div className="relative aspect-[3/4]">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={`${product.name} thumbnail`}
                      fill
                      sizes="(max-width: 768px) 25vw, 12vw"
                      className="object-contain p-1"
                      unoptimized
                    />
                  ) : (
                    <div className="h-full" />
                  )}
                </div>
              </button>
            </div>

            <p className="mt-2 text-[10px] text-[#827b72]">
              Product imagery may vary slightly depending on your screen.
            </p>
          </section>

          <section className="md:sticky md:top-4">
            <p className="mb-1.5 text-[10px] font-medium tracking-[0.2em] text-[#9b7842]">
              WOGUE COLLECTION
            </p>

            <h1 className="max-w-xl text-xl font-medium leading-snug tracking-tight sm:text-2xl lg:text-3xl">
              {product.name}
            </h1>

            <p className="mt-2 text-lg font-medium">{formattedPrice}</p>

            <div className="my-3 h-px bg-[#e9e3da]" />

            <div className="space-y-1.5 text-xs leading-5 text-[#6b665f]">
              <p>
                {product.description ||
                  "Designed for effortless everyday style."}
              </p>

              {product.category && (
                <p>
                  Category:{" "}
                  <span className="capitalize text-[#211e1a]">
                    {product.category}
                  </span>
                </p>
              )}
            </div>

            {availableSizes.length > 0 && (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="text-[10px] font-semibold tracking-[0.12em]">
                    SELECT SIZE
                  </h2>
                  <span className="text-[10px] text-[#827b72]">
                    {selectedSize
                      ? `Selected: ${selectedSize}`
                      : "Choose your size"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      aria-pressed={selectedSize === size}
                      className={`min-w-10 border px-3 py-2 text-xs transition ${
                        selectedSize === size
                          ? "border-[#211e1a] bg-[#211e1a] text-white"
                          : "border-[#e5ded4] bg-white hover:border-[#211e1a]"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <h2 className="mb-2 text-[10px] font-semibold tracking-[0.12em]">
                QUANTITY
              </h2>

              <div className="flex h-9 w-28 items-center justify-between border border-[#e5ded4]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  className="flex h-full w-9 items-center justify-center disabled:opacity-30"
                >
                  <Minus size={13} />
                </button>

                <span className="text-xs tabular-nums">{quantity}</span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= stock}
                  onClick={() =>
                    setQuantity((current) => Math.min(stock, current + 1))
                  }
                  className="flex h-full w-9 items-center justify-center disabled:opacity-30"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            <div className="mt-3 text-[11px]">
              {stock > 0 ? (
                <p className="text-[#47734e]">
                  In stock{stock <= 5 ? ` · Only ${stock} left` : ""}
                </p>
              ) : (
                <p className="text-red-700">Out of stock</p>
              )}
            </div>

            <button
              type="button"
              onClick={addToBag}
              disabled={stock <= 0}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#211e1a] px-4 py-3 text-[10px] font-medium tracking-[0.16em] text-white transition-colors duration-200 hover:bg-[#B89152] hover:text-black disabled:cursor-not-allowed disabled:bg-[#a7a19a]"
                         >
              <ShoppingBag size={15} strokeWidth={1.7} />
              {stock <= 0
                ? "OUT OF STOCK"
                : addedToBag
                  ? "ADDED TO BAG"
                  : "ADD TO BAG"}
            </button>

            <p className="mt-2 text-center text-[10px] text-[#827b72]">
              {addedToBag
                ? "Your bag has been updated."
                : "Select your options before adding this item to your bag."}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#e9e3da] py-3">
              <div className="flex items-center gap-1.5 text-[10px] text-[#6b665f]">
                <Truck size={15} strokeWidth={1.5} />
                <span>Delivery</span>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-[#6b665f]">
                <RotateCcw size={15} strokeWidth={1.5} />
                <span>Returns</span>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-[#6b665f]">
                <ShieldCheck size={15} strokeWidth={1.5} />
                <span>Secure checkout</span>
              </div>
            </div>

            <div className="mt-1 divide-y divide-[#e9e3da]">
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10px] font-semibold tracking-[0.12em]">
                  PRODUCT DETAILS
                  <ChevronDown
                    size={15}
                    className="shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>

                <div className="pt-2 text-xs leading-5 text-[#6b665f]">
                  <p>
                    {product.description ||
                      "Product details will be available soon."}
                  </p>
                  <p className="mt-1.5">
                    Category:{" "}
                    <span className="capitalize">{product.category}</span>
                  </p>
                  <p className="mt-1">
                    Collection:{" "}
                    <span className="capitalize">{product.gender}</span>
                  </p>
                </div>
              </details>

              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[10px] font-semibold tracking-[0.12em]">
                  SHIPPING &amp; RETURNS
                  <ChevronDown
                    size={15}
                    className="shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>

                <p className="pt-2 text-xs leading-5 text-[#6b665f]">
                  Please check the shipping and returns policy on our store
                  before placing your order.
                </p>
              </details>
            </div>
          </section>
        </div>

        <ProductReviews productId={product.id} />
      </div>
    </main>
  );
}