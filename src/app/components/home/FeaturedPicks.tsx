"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getProducts, type Product } from "@/lib/products";
import ProductCard from "@/app/components/products/ProductCard";

export default function FeaturedPicks() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getProducts()
      .then((data) => {
        if (active) {
          setProducts(Array.isArray(data) ? data : []);
        }
      })
      .catch((error) => {
        console.error("Failed to load featured products:", error);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-wogue-white py-16 md:py-20">
      <div className="mx-auto max-w-[1440px] px-5 md:px-8 lg:px-10">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-wogue-gray">
              Curated For You
            </p>

            <h2 className="font-serif text-3xl text-wogue-charcoal md:text-4xl">
              Featured Picks
            </h2>
            
          </div>

          <Link
            href="/men/t-shirts"
            className="hidden text-sm font-medium text-wogue-charcoal transition-colors duration-200 hover:text-wogue-gold sm:block"
          >
            VIEW ALL
          </Link>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-wogue-gray">
            Loading featured products...
          </p>
        ) : products.length === 0 ? (
          <p className="py-12 text-center text-sm text-wogue-gray">
            No products available yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {products.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        )}

        <div className="mt-10 text-center sm:hidden">
          <Link
            href="/men/t-shirts"
            className="inline-block border-b border-wogue-charcoal pb-1 text-sm font-medium tracking-wide text-wogue-charcoal"
          >
            VIEW ALL
          </Link>
        </div>
      </div>
    </section>
  );
}