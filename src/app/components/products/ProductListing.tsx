"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
  Star,
} from "lucide-react";

import type { Product } from "@/lib/products";
import ProductCard from "@/app/components/products/ProductCard";
import type { ProductFilterValues } from "@/app/components/products/ProductFilters";

type ProductListingProps = {
  products: Product[];
};

const INITIAL_FILTERS: ProductFilterValues = {
  sort: "featured",
  inStockOnly: false,
  minPrice: "",
  maxPrice: "",
};

const SORT_OPTIONS: {
  value: ProductFilterValues["sort"];
  label: string;
}[] = [
  { value: "featured", label: "Recommended" },
  { value: "newest", label: "What's New" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
];

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];
const ATTRIBUTES = [
  { key: "fabric", label: "Fabric" },
  { key: "fit", label: "Fit" },
  { key: "pattern", label: "Pattern" },
  { key: "occasion", label: "Occasion" },
] as const;
type Attribute = (typeof ATTRIBUTES)[number]["key"];
const EMPTY_ATTRIBUTES: Record<Attribute, string[]> = {
  fabric: [], fit: [], pattern: [], occasion: [],
};
function normalize(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}
function unique(values: (string | null | undefined)[]) {
  const map = new Map<string, string>();
  for (const value of values) {
    if (value?.trim()) map.set(normalize(value), value.trim());
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

const COLOR_OPTIONS = [
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Beige", hex: "#D9C6A5" },
  { name: "Brown", hex: "#795548" },
  { name: "Blue", hex: "#315B8A" },
  { name: "Green", hex: "#52765B" },
  { name: "Grey", hex: "#9B9B9B" },
  { name: "Red", hex: "#A63838" },
];

const PRICE_RANGES = [
  { label: "Under ₹500", min: "", max: "499.99" },
  { label: "₹500 – ₹999", min: "500", max: "999.99" },
  { label: "₹1,000 – ₹1,999", min: "1000", max: "1999.99" },
  { label: "₹2,000 and above", min: "2000", max: "" },
];

export default function ProductListing({
  products,
}: ProductListingProps) {
  const [filters, setFilters] =
    useState<ProductFilterValues>(INITIAL_FILTERS);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
const [openSections, setOpenSections] = useState<string[]>([
  "Category",
  "Price",
  "Size",
  "Colour",
  "Fabric",
  "Fit",
  "Pattern",
  "Occasion",
  "Customer Rating",
  "Availability",
]);

  const [attributes, setAttributes] = useState(EMPTY_ATTRIBUTES);
  const [minRating, setMinRating] = useState(0);
  const [outOfStockOnly, setOutOfStockOnly] = useState(false);
  const categoryOptions = unique(products.map(p => p.category));
  const availableSizes = unique(products.flatMap(p => Array.isArray(p.sizes) ? p.sizes : []));
  const sizeOptions = [...SIZE_OPTIONS.filter(s => availableSizes.some(v => normalize(v) === normalize(s))), ...availableSizes.filter(s => !SIZE_OPTIONS.some(v => normalize(v) === normalize(s)))];
  const colorOptions = unique(products.map(p => p.color)).map(name => ({
    name, hex: COLOR_OPTIONS.find(c => normalize(c.name) === normalize(name))?.hex
      ?? ({ navy: "#253550", burgundy: "#722D3A", olive: "#747C62", pink: "#E8A9BD", purple: "#80558C", yellow: "#E5B83B", orange: "#E08A42", ivory: "#FFFFF0", gray: "#9B9B9B", maroon: "#800000" } as Record<string,string>)[normalize(name)] ?? null,
  }));
  const priceCeiling = Math.max(1, ...products.map(p => Number(p.price)).filter(Number.isFinite));
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        sortRef.current &&
        !sortRef.current.contains(event.target as Node)
      ) {
        setSortOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSortOpen(false);
        setMobileFiltersOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by selected categories
    if (selectedCategories.length > 0) {
      result = result.filter((product) =>
        selectedCategories.some(category => normalize(category) === normalize(product.category))
      );
    }
    // Filter by selected sizes
    if (selectedSizes.length > 0) {
      result = result.filter((product) =>
        selectedSizes.some((size) =>
          Array.isArray(product.sizes) && product.sizes.some(value => normalize(value) === normalize(size))
        )
      );
    }

    // Filter by selected colors
    if (selectedColors.length > 0) {
      result = result.filter((product) =>
        selectedColors.some(
          (color) =>
            product.color?.trim().toLowerCase() === color.toLowerCase()
        )
      );
    }

    

    for (const { key } of ATTRIBUTES) {
      if (attributes[key].length) {
        result = result.filter(product => attributes[key].some(value => normalize(value) === normalize(product[key])));
      }
    }
    if (minRating > 0) {
      result = result.filter(product => Number(product.reviews) > 0 && Number(product.rating) >= minRating);
    }
    if (outOfStockOnly) {
      result = result.filter(product => Number(product.stock) <= 0);
    }
    if (filters.inStockOnly) {
      result = result.filter((product) => Number(product.stock) > 0);
    }

    if (filters.minPrice.trim() !== "") {
      const min = Number(filters.minPrice);

      if (Number.isFinite(min) && min >= 0) {
        result = result.filter(
          (product) => Number(product.price) >= min
        );
      }
    }

    if (filters.maxPrice.trim() !== "") {
      const max = Number(filters.maxPrice);

      if (Number.isFinite(max) && max >= 0) {
        result = result.filter(
          (product) => Number(product.price) <= max
        );
      }
    }

    switch (filters.sort) {
      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        );
        break;

      case "price-low":
        result.sort(
          (a, b) => Number(a.price) - Number(b.price)
        );
        break;

      case "price-high":
        result.sort(
          (a, b) => Number(b.price) - Number(a.price)
        );
        break;

      case "featured":
      default:
        break;
    }

    return result;
  }, [products, filters, selectedSizes, selectedColors, selectedCategories, attributes, minRating, outOfStockOnly]);

  const hasActiveFilters =
    filters.inStockOnly ||
    filters.minPrice !== "" ||
    filters.maxPrice !== "" ||
    selectedSizes.length > 0 ||
    selectedColors.length > 0 || selectedCategories.length > 0 ||
    Object.values(attributes).some(values => values.length > 0) ||
    minRating > 0 || outOfStockOnly;

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedCategories([]);
    setAttributes(EMPTY_ATTRIBUTES);
    setMinRating(0);
    setOutOfStockOnly(false);
  }

  function toggleSection(section: string) {
    setOpenSections((current) =>
      current.includes(section)
        ? current.filter((item) => item !== section)
        : [...current, section]
    );
  }

  function toggleSize(size: string) {
    setSelectedSizes((current) =>
      current.includes(size)
        ? current.filter((item) => item !== size)
        : [...current, size]
    );
  }

  function toggleColor(color: string) {
    setSelectedColors((current) =>
      current.includes(color)
        ? current.filter((item) => item !== color)
        : [...current, color]
    );
  }

  function selectSort(value: ProductFilterValues["sort"]) {
    setFilters((current) => ({
      ...current,
      sort: value,
    }));
    setSortOpen(false);
  }

  function renderSidebar(mobile = false) {
    const section = (title: string, content: ReactNode, count = 0) => {
      const expanded = openSections.includes(title);
      return (
        <div className="border-b border-[#E5DED4] py-3 last:border-b-0">
          <button type="button" aria-expanded={expanded} onClick={() => toggleSection(title)}
            className="flex w-full items-center justify-between gap-2 text-left hover:text-[#B89152]">
            <span className="text-[12px] font-semibold">{title}</span>
            <span className="flex items-center gap-2 text-[#9B7544]">
              {count > 0 && <span className="text-[10px]">{count}</span>}
              {expanded ? <Minus size={14} /> : <Plus size={14} />}
            </span>
          </button>
          {expanded && <div className="mt-3">{content}</div>}
        </div>
      );
    };
    const choices = (options: string[], selected: string[], toggle: (value: string) => void) => (
      options.length ? <div className="space-y-2.5">
        {options.map(value => <label key={value} className="flex cursor-pointer items-center gap-2 text-xs text-[#6B665F] hover:text-[#9B7544]">
          <input type="checkbox" checked={selected.includes(value)} onChange={() => toggle(value)} className="size-3.5 accent-[#B89152]" />
          {value}
        </label>)}
      </div> : <p className="text-[11px] text-[#81796F]">No options available yet.</p>
    );
    return (
      <aside className="w-full rounded-sm border border-[#E5DED4] bg-white px-3 py-2">
        {!mobile && <div className="flex items-center justify-between gap-2 border-b border-[#E5DED4] pb-3 pt-1">
          <h2 className="flex items-center gap-2 font-serif text-lg"><SlidersHorizontal size={15} /> Filters</h2>
          <button type="button" onClick={clearFilters} className="text-[10px] font-medium uppercase text-[#9B7544] hover:text-black">Clear all</button>
        </div>}
        {section("Category", choices(categoryOptions, selectedCategories, value => setSelectedCategories(current => current.includes(value) ? current.filter(v => v !== value) : [...current, value])), selectedCategories.length)}
        {section("Price", <div className="space-y-3">
          <label className="block text-[11px] text-[#6B665F]">Maximum price
            <input type="range" min={0} max={Math.max(priceCeiling, Number(filters.maxPrice) || 0)} step="any"
              value={filters.maxPrice === "" ? priceCeiling : Number(filters.maxPrice)}
              onChange={e => setFilters(current => ({ ...current, maxPrice: e.target.value }))}
              className="mt-2 w-full accent-[#B89152]" />
          </label>
          <div className="flex items-center gap-2">
            {(["minPrice", "maxPrice"] as const).map(key => <label key={key} className="min-w-0 flex-1 text-[10px] text-[#6B665F]">
              {key === "minPrice" ? "Min (₹)" : "Max (₹)"}
              <input type="number" min="0" step="any" placeholder={key === "minPrice" ? "0" : String(priceCeiling)} value={filters[key]}
                onChange={e => setFilters(current => ({ ...current, [key]: e.target.value }))}
                className="mt-1 w-full min-w-0 rounded-sm border border-[#E5DED4] px-2 py-2 text-xs outline-none focus:border-[#B89152]" />
            </label>)}
          </div>
          {PRICE_RANGES.map(range => <label key={range.label} className="flex items-center gap-2 text-xs text-[#6B665F]">
            <input type="radio" name={mobile ? "mobile-price" : "desktop-price"} checked={filters.minPrice === range.min && filters.maxPrice === range.max}
              onChange={() => setFilters(current => ({ ...current, minPrice: range.min, maxPrice: range.max }))} className="accent-[#B89152]" />{range.label}
          </label>)}
        </div>, Number(filters.minPrice !== "" || filters.maxPrice !== ""))}
        {section("Size", <div className="flex flex-wrap gap-2">
          {sizeOptions.map(size => <button type="button" key={size} aria-pressed={selectedSizes.includes(size)} onClick={() => toggleSize(size)}
            className={`min-w-9 rounded-sm border px-2 py-1.5 text-[11px] ${selectedSizes.includes(size) ? "border-[#B89152] bg-[#111111] text-[#FDE6B3]" : "border-[#E5DED4] hover:border-[#B89152]"}`}>{size}</button>)}
          {!sizeOptions.length && <p className="text-xs text-[#81796F]">No sizes available.</p>}
        </div>, selectedSizes.length)}
        {section("Colour", <div className="grid grid-cols-2 gap-2">
          {colorOptions.map(color => <button key={color.name} type="button" aria-pressed={selectedColors.includes(color.name)} onClick={() => toggleColor(color.name)}
            className="flex min-w-0 items-center gap-2 text-left text-[11px] text-[#6B665F] hover:text-[#9B7544]">
            <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border border-[#D9D3CB] ${selectedColors.includes(color.name) ? "ring-2 ring-[#B89152] ring-offset-1" : ""}`} style={{ backgroundColor: color.hex ?? "transparent" }}>
              {selectedColors.includes(color.name) && <Check size={11} className="rounded-full bg-white text-black" />}
            </span><span className="break-words">{color.name}</span>
          </button>)}
          {!colorOptions.length && <p className="col-span-2 text-xs text-[#81796F]">No colours available yet.</p>}
        </div>, selectedColors.length)}
        {ATTRIBUTES.map(({ key, label }) => <div key={key} className="border-b border-[#E5DED4]">
          {section(label, choices(unique(products.map(p => p[key])), attributes[key], value => setAttributes(current => ({
            ...current, [key]: current[key].includes(value) ? current[key].filter(v => v !== value) : [...current[key], value],
          }))), attributes[key].length)}
        </div>)}
        {section("Customer Rating", <div className="space-y-2.5">
          {[0, 4, 3, 2, 1].map(rating => <label key={rating} className="flex items-center gap-2 text-xs text-[#6B665F]">
            <input type="radio" name={mobile ? "mobile-rating" : "desktop-rating"} checked={minRating === rating} onChange={() => setMinRating(rating)} className="accent-[#B89152]" />
            {rating === 0 ? "All ratings" : <><Star size={13} className="fill-[#B89152] text-[#B89152]" />{rating} & above</>}
          </label>)}
        </div>, Number(minRating > 0))}
        {section("Availability", <div className="space-y-2.5">
          {[{ label: "All products", value: "all" }, { label: "In stock", value: "in" }, { label: "Out of stock", value: "out" }].map(option => <label key={option.value} className="flex items-center gap-2 text-xs text-[#6B665F]">
            <input type="radio" name={mobile ? "mobile-stock" : "desktop-stock"} checked={option.value === (outOfStockOnly ? "out" : filters.inStockOnly ? "in" : "all")} onChange={() => {
              setOutOfStockOnly(option.value === "out"); setFilters(current => ({ ...current, inStockOnly: option.value === "in" }));
            }} className="accent-[#B89152]" />{option.label}
          </label>)}
        </div>, Number(filters.inStockOnly || outOfStockOnly))}
      </aside>
    );
  }

  return (
    <section className="w-full">
      {/* Compact toolbar */}
      <div className="sticky top-0 z-20 bg-white">
        <div className="flex min-h-[42px] items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors hover:text-[#B89152] lg:hidden"
          >
            <SlidersHorizontal size={15} />
            Filters
          </button>

          <div ref={sortRef} className="relative ml-auto">
            <button
              type="button"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((open) => !open)}
              className="flex min-w-[190px] items-center justify-between gap-3 rounded-[4px] border border-[#E5DED4] bg-white px-3 py-2.5 text-[11px] transition-colors duration-200 hover:border-[#B89152]"
            >
              <span className="text-[#81796F]">Sort by:</span>

              <span className="font-medium text-[#111111]">
                {SORT_OPTIONS.find(
                  (option) => option.value === filters.sort
                )?.label ?? "Recommended"}
              </span>

              <ChevronDown
                size={14}
                strokeWidth={1.6}
                className={`shrink-0 text-[#9B7544] transition-transform duration-200 ${
                  sortOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {sortOpen && (
              <div
                role="listbox"
                aria-label="Sort products"
                className="absolute right-0 top-full z-50 mt-2 w-full min-w-[205px] overflow-hidden rounded-[4px] border border-[#E5DED4] bg-white p-1 shadow-[0_6px_20px_rgba(17,17,17,0.08)]"
              >
                {SORT_OPTIONS.map((option) => {
                  const selected = filters.sort === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => selectSort(option.value)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[3px] px-3 py-2.5 text-left text-[11px] transition-colors duration-200 ${
                        selected
                          ? "bg-[#F7F2E9] font-medium text-[#9B7544]"
                          : "text-[#111111] hover:bg-[#F8F8F8] hover:text-[#9B7544]"
                      }`}
                    >
                      <span>{option.label}</span>

                      {selected && (
                        <Check
                          size={13}
                          strokeWidth={1.8}
                          className="text-[#B89152]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar and products */}
      <div className="px-2 sm:px-4">
        <div className="flex items-start gap-4 lg:gap-6">
          <div className="hidden w-[220px] shrink-0 pt-3 lg:block">
            {renderSidebar()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex min-h-[38px] items-center justify-between gap-3 border-b border-[#E5DED4]">
              <p className="text-[11px] text-[#6B665F]">
                Showing{" "}
                <span className="font-medium text-[#111111]">
                  {filteredProducts.length}
                </span>{" "}
                of {products.length} products
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[10px] font-medium uppercase tracking-wider text-[#9B7544] transition-colors hover:text-black"
                >
                  Reset filters
                </button>
              )}
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 py-3 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <div key={product.id} className="min-w-0">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex min-h-[280px] flex-col items-center justify-center px-4 text-center">
                <h2 className="font-serif text-2xl">
                  No products found
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-[#81796F]">
                  Try changing your filters to discover more pieces.
                </p>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 border border-[#B89152] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-[#B89152] hover:text-white"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setMobileFiltersOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <div className="absolute inset-y-0 left-0 flex w-[min(88%,360px)] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5DED4] px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider">
                  Filters
                </h2>
                <p className="mt-0.5 text-[11px] text-[#81796F]">
                  Refine your selection
                </p>
              </div>

              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 transition-colors hover:text-[#B89152]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4">
              {renderSidebar(true)}
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-[#E5DED4] p-3">
              <button
                type="button"
                onClick={clearFilters}
                className="border border-[#E5DED4] py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors hover:border-[#B89152] hover:text-[#9B7544]"
              >
                Clear all
              </button>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="bg-[#111111] py-2.5 text-[11px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#B89152]"
              >
                Show {filteredProducts.length} items
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}