
"use client";

type SortOption = "featured" | "newest" | "price-low" | "price-high";

export type ProductFilterValues = {
  sort: SortOption;
  inStockOnly: boolean;
  minPrice: string;
  maxPrice: string;
};

type ProductFiltersProps = {
  values: ProductFilterValues;
  onChange: (values: ProductFilterValues) => void;
  onClear: () => void;
};

export default function ProductFilters({
  values,
  onChange,
  onClear,
}: ProductFiltersProps) {
  return (
    <section className="mb-8 border-y border-[#d9d3cb] py-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="flex flex-col gap-2 text-xs text-[#6b665f]">
            Sort by
            <select
              value={values.sort}
              onChange={(event) =>
                onChange({
                  ...values,
                  sort: event.target.value as SortOption,
                })
              }
              className="min-w-0 border border-[#d9d3cb] bg-white px-3 py-2.5 text-sm text-[#211e1a] outline-none focus:border-[#c8a46a]"
            >
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>

          <label className="flex flex-col gap-2 text-xs text-[#6b665f]">
            Minimum price (₹)
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={values.minPrice}
              onChange={(event) =>
                onChange({
                  ...values,
                  minPrice: event.target.value,
                })
              }
              className="w-full border border-[#d9d3cb] bg-white px-3 py-2.5 text-sm text-[#211e1a] outline-none focus:border-[#c8a46a]"
            />
          </label>

          <label className="flex flex-col gap-2 text-xs text-[#6b665f]">
            Maximum price (₹)
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={values.maxPrice}
              onChange={(event) =>
                onChange({
                  ...values,
                  maxPrice: event.target.value,
                })
              }
              className="w-full border border-[#d9d3cb] bg-white px-3 py-2.5 text-sm text-[#211e1a] outline-none focus:border-[#c8a46a]"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 self-end pb-3 text-sm text-[#211e1a]">
            <input
              type="checkbox"
              checked={values.inStockOnly}
              onChange={(event) =>
                onChange({
                  ...values,
                  inStockOnly: event.target.checked,
                })
              }
              className="accent-[#c8a46a]"
            />
            In stock
          </label>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="self-start text-xs font-semibold uppercase tracking-[0.12em] text-[#81796f] underline underline-offset-4 transition hover:text-[#9b7544] lg:self-end lg:pb-2"
        >
          Clear filters
        </button>
      </div>
    </section>
  );
}
