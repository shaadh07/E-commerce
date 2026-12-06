import { Suspense } from "react";
import Link from "next/link";
import { getProducts } from "@/lib/products";
import ProductListing from "@/app/components/products/ProductListing";

type PageProps = {
  searchParams: Promise<{
    q?: string | string[];
  }>;
};

async function SearchContent({ searchParams }: PageProps) {
  const params = await searchParams;

  const query =
    typeof params.q === "string" ? params.q.trim() : "";

  const keywords = query.toLowerCase().split(/\s+/).filter(Boolean);

  const products = query ? await getProducts() : [];

  const results = products.filter((product) => {
    const searchableText = [
      product.name,
      product.description,
      product.category,
      product.gender,
      product.color,
      product.fabric,
      product.fit,
      product.pattern,
      product.occasion,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return keywords.every((keyword) =>
      searchableText.includes(keyword)
    );
  });

  return (
    <main className="min-h-screen bg-white px-4 py-6 text-[#111111] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1600px]">

        {/* Breadcrumb */}
        <nav className="mb-4 text-[11px] text-[#81796F]">
          <Link href="/" className="hover:text-[#B89152]">
            Home
          </Link>

          <span className="mx-2">/</span>
          Search
        </nav>

        {/* Page Title */}
        <section className="mb-5 border-b border-[#E5DED4] pb-5">
          <h1 className="font-serif text-3xl md:text-4xl">
            Search Results
          </h1>

          {query && (
            <p className="mt-2 text-sm text-[#6B665F]">
              {results.length}{" "}
              {results.length === 1 ? "result" : "results"} for{" "}
              <span className="font-medium text-[#111111]">
                &quot;{query}&quot;
              </span>
            </p>
          )}
        </section>

        {/* Products */}
        {!query ? (
          <div className="py-20 text-center">
            <h2 className="font-serif text-2xl">
              Discover your style
            </h2>

            <p className="mt-2 text-sm text-[#81796F]">
              Search for products using the search bar.
            </p>
          </div>
        ) : (
          <ProductListing key={query} products={results} />
        )}
      </div>
    </main>
  );
}

export default function SearchPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center bg-white">
          <p className="text-xs uppercase tracking-widest text-[#9B7544]">
            Searching Wogue...
          </p>
        </main>
      }
    >
      <SearchContent {...props} />
    </Suspense>
  );
}