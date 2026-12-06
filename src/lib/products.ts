import { supabase } from "@/lib/supabase";

export type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  gender: "men" | "women";
  category: string;
  image_url: string;
  sizes: string[];
  stock: number;

  color?: string | null;
  fabric?: string | null;
  fit?: string | null;
  pattern?: string | null;
  occasion?: string | null;

  rating?: number | null;
  reviews?: number | null;

  created_at: string;
};

type ProductFilters = {
  gender?: "men" | "women";
  category?: string;
};

type ProductReviewRating = {
  product_id: number;
  rating: number;
};

export async function getProducts(
  filters: ProductFilters = {}
): Promise<Product[]> {
  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters.gender) {
    query = query.eq("gender", filters.gender);
  }

  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Failed to fetch products:", error.message);
    throw new Error("Could not load products.");
  }

  const products = (data ?? []) as Product[];

  if (products.length === 0) {
    return [];
  }

  const productIds = products.map((product) => product.id);

  const { data: reviewData, error: reviewError } = await supabase
    .from("product_reviews")
    .select("product_id, rating")
    .in("product_id", productIds);

  if (reviewError) {
    console.error(
      "Failed to fetch product reviews:",
      reviewError.message
    );

    // Keep products visible even if reviews cannot be loaded.
    return products.map((product) => ({
      ...product,
      rating: null,
      reviews: 0,
    }));
  }

  const reviews = (reviewData ?? []) as ProductReviewRating[];

  const ratingTotals = new Map<
    number,
    { total: number; count: number }
  >();

  for (const review of reviews) {
    const current = ratingTotals.get(Number(review.product_id)) ?? {
      total: 0,
      count: 0,
    };

    current.total += Number(review.rating);
    current.count += 1;

    ratingTotals.set(Number(review.product_id), current);
  }

  return products.map((product) => {
    const summary = ratingTotals.get(Number(product.id));

    return {
      ...product,
      rating: summary
        ? Math.round((summary.total / summary.count) * 10) / 10
        : null,
      reviews: summary?.count ?? 0,
    };
  });
}