import Link from "next/link";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/products";
import ProductListing from "@/app/components/products/ProductListing";

export const instant = false;

const CATEGORY_MAP: Record<string, string> = {
  "t-shirts": "T-Shirts",
  shirts: "Shirts",
  pants: "Pants",
  jeans: "Jeans",
  tops: "Tops",
  churidar: "Churidar",
  skirts: "Skirts",
  gown: "Gown",
};

type PageProps = {
  params: Promise<{
    gender: string;
    category: string;
  }>;
};

export default async function CategoryPage({ params }: PageProps) {
  const { gender, category } = await params;

  if (gender !== "men" && gender !== "women") {
    notFound();
  }

  const categoryName = CATEGORY_MAP[category.toLowerCase()];

  if (!categoryName) {
    notFound();
  }

  const products = await getProducts({
    gender,
    category: categoryName,
  });

  const validProducts = products.filter(
    (product) =>
      product != null &&
      product.id != null &&
      Number.isFinite(Number(product.id))
  );

  return (
    <main className="min-h-screen bg-white px-4 py-8 text-[#211e1a] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px]">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 text-xs text-[#81796f]"
        >
          <Link href="/" className="hover:underline">
            Home
          </Link>

          <span className="mx-2">/</span>
          <span className="capitalize">{gender}</span>
          <span className="mx-2">/</span>
          <span>{categoryName}</span>
        </nav>

        <header className="mb-8">
          <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-[#9b7544]">
            The Wogue collection
          </p>

          <h1 className="font-serif text-3xl capitalize sm:text-4xl">
            {gender}&apos;s {categoryName}
          </h1>

          <p className="mt-2 text-sm text-[#81796f]">
            Discover pieces selected for your everyday wardrobe.
          </p>
        </header>

        <ProductListing products={validProducts} />
      </div>
    </main>
  );
}