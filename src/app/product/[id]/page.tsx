import { Suspense } from "react";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ProductDetail from "@/app/components/products/ProductDetail";
import type { Product } from "@/lib/products";

export const instant = false;

type PageProps = {
  params: Promise<{ id: string }>;
};

function ProductLoading() {
  return (
    <main className="min-h-screen bg-white px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1400px] animate-pulse">
        <div className="mb-8 h-4 w-48 bg-[#f3f0eb]" />

        <div className="grid gap-10 md:grid-cols-2">
          <div className="aspect-[4/5] bg-[#f3f0eb]" />

          <div className="space-y-5">
            <div className="h-4 w-32 bg-[#f3f0eb]" />
            <div className="h-10 w-3/4 bg-[#f3f0eb]" />
            <div className="h-6 w-28 bg-[#f3f0eb]" />
            <div className="h-24 bg-[#f3f0eb]" />
            <div className="h-14 bg-[#f3f0eb]" />
          </div>
        </div>
      </div>
    </main>
  );
}

async function ProductContent({ id }: { id: string }) {
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    console.error("Failed to load product:", error.message);
    throw new Error("Could not load this product.");
  }

  if (!data) {
    notFound();
  }

  const product = data as Product;

  return <ProductDetail product={product} />;
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <Suspense fallback={<ProductLoading />}>
      <ProductContent id={id} />
    </Suspense>
  );
}