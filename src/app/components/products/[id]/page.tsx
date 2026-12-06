
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ProductDetail from "@/app/components/products/ProductDetail";
import type { Product } from "@/lib/products";

export const instant = false;

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;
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
