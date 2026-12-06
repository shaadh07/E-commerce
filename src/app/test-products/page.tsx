
import Image from "next/image";
import { Suspense } from "react";
import { getProducts } from "@/lib/products";

export default function TestProductsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="mb-8 text-2xl font-semibold">
        Wogue Products Test
      </h1>

      <Suspense
        fallback={
          <p className="text-gray-600">Loading products...</p>
        }
      >
        <ProductsList />
      </Suspense>
    </main>
  );
}

async function ProductsList() {
  let products;

  try {
    products = await getProducts();
  } catch {
    return (
      <div>
        <h2 className="text-xl font-semibold">
          Could not load products
        </h2>
        <p className="mt-2 text-gray-600">
          Check the terminal for the Supabase error.
        </p>
      </div>
    );
  }

  if (products.length === 0) {
    return <p>No products found in Supabase.</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
      {products.map((product) => (
        <article key={product.id}>
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#f4ede4]">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-500">
                Image unavailable
              </div>
            )}
          </div>

          <h2 className="mt-3 font-medium">{product.name}</h2>

          <p className="mt-1 text-sm text-gray-600">
            {product.gender} · {product.category}
          </p>

          <p className="mt-1 font-semibold">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </p>
        </article>
      ))}
    </div>
  );
}
