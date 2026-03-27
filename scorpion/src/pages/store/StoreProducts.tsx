// src/pages/store/StoreProducts.tsx

import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const API_BASE_URL = "http://localhost/quickcart-api";

interface Product {
  id: number | string;
  name: string;
  price: number | string | null;
  sale_price?: number | string | null;
  salePrice?: number | string | null;
  image: string | null;
  unit: string | null;
  is_featured: boolean | number;
  pack_size?: number | string | null; // NEW: pieces per pack
}

const toNumber = (
  value: number | string | null | undefined
): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
};

const getSalePrice = (p: Product): number | null => {
  const raw = p.sale_price ?? p.salePrice ?? null;
  return toNumber(raw as any);
};

// NEW: get pack size as number
const getPackSize = (p: Product): number | null => {
  const raw = p.pack_size ?? null;
  return toNumber(raw as any);
};

interface Category {
  id: number | string;
  name: string;
  image?: string;
}

export default function StoreProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";

  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState("featured");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100]);
  const [maxPrice, setMaxPrice] = useState<number>(100);
  const [filterOpen, setFilterOpen] = useState(false);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["store-categories"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/categories/get_categories.php`);
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Category API error");
      return json.data as Category[];
    },
  });

  const {
    data: products = [],
    isLoading,
    error,
  } = useQuery<Product[]>({
    queryKey: ["store-products", selectedCategory, search],
    queryFn: async () => {
      const params = new URLSearchParams();

      if (selectedCategory !== "all") {
        params.append("category_id", selectedCategory);
      }
      if (search) {
        params.append("search", search);
      }

      const res = await fetch(
        `${API_BASE_URL}/products/get_products.php?${params.toString()}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Products API error");
      }
      return json.data as Product[];
    },
  });

  useEffect(() => {
    if (!products || products.length === 0) return;

    const allPrices = products
      .map((p) => {
        const sale = getSalePrice(p);
        const regular = toNumber(p.price);
        return sale ?? regular;
      })
      .filter((v): v is number => v != null);

    if (allPrices.length === 0) return;

    const highest = Math.ceil(Math.max(...allPrices));

    setMaxPrice(highest);
    setPriceRange([0, highest]);
  }, [products]);

  const sortedProducts = useMemo(() => {
    const getEffectivePrice = (p: Product) => {
      const sale = getSalePrice(p);
      const regular = toNumber(p.price);
      return sale ?? regular ?? 0;
    };

    const filtered = products.filter((p) => {
      const price = getEffectivePrice(p);
      return price >= priceRange[0] && price <= priceRange[1];
    });

    const arr = [...filtered];

    switch (sortBy) {
      case "price_low":
        arr.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
        break;
      case "price_high":
        arr.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
        break;
      case "sale":
        arr.sort((a, b) => {
          const aOnSale = getSalePrice(a) !== null;
          const bOnSale = getSalePrice(b) !== null;
          if (aOnSale && !bOnSale) return -1;
          if (!aOnSale && bOnSale) return 1;
          return getEffectivePrice(b) - getEffectivePrice(a);
        });
        break;
      case "newest":
        arr.sort((a, b) => Number(b.id) - Number(a.id));
        break;
      case "featured":
      default:
        arr.sort((a, b) => {
          const aFeat = a.is_featured === true || a.is_featured === 1;
          const bFeat = b.is_featured === true || b.is_featured === 1;
          if (aFeat && !bFeat) return -1;
          if (!aFeat && bFeat) return 1;
          return Number(b.id) - Number(a.id);
        });
    }

    return arr;
  }, [products, sortBy, priceRange]);

  const activeFiltersCount = [
    selectedCategory !== "all",
    priceRange[0] > 0 || priceRange[1] < maxPrice,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSelectedCategory("all");
    setPriceRange([0, maxPrice]);
    setSearch("");
    setSortBy("featured");

    const params = new URLSearchParams(searchParams);
    params.delete("search");
    setSearchParams(params);
  };

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6 text-white">All Products</h1>

        {/* Search + top filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => {
                const val = e.target.value;
                setSearch(val);

                const params = new URLSearchParams(searchParams);
                if (val) {
                  params.set("search", val);
                } else {
                  params.delete("search");
                }
                setSearchParams(params);
              }}
              className="pl-10"
            />
          </div>

          {/* Mobile filters */}
          <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="sm:hidden relative">
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                Filters
                {activeFiltersCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                    {activeFiltersCount}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-6">
                {/* Category */}
                <div className="space-y-3">
                  <Label>Category</Label>
                  <Select
                    value={selectedCategory}
                    onValueChange={setSelectedCategory}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Price range (mobile) */}
                <div className="space-y-3">
                  <Label>
                    Price Range: ₹{priceRange[0]} - ₹{priceRange[1]}
                  </Label>
                  <Slider
                    value={priceRange}
                    onValueChange={(value) =>
                      setPriceRange(value as [number, number])
                    }
                    min={0}
                    max={maxPrice}
                    step={1}
                    className="mt-2"
                  />
                </div>

                {/* Sort */}
                <div className="space-y-3">
                  <Label>Sort By</Label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="featured">Featured</SelectItem>
                      <SelectItem value="newest">Newest</SelectItem>
                      <SelectItem value="price_low">
                        Price: Low to High
                      </SelectItem>
                      <SelectItem value="price_high">
                        Price: High to Low
                      </SelectItem>
                      <SelectItem value="sale">On Sale</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={clearFilters}
                >
                  Clear All Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop category + sort */}
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}
          >
            <SelectTrigger className="hidden sm:flex w-48">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="hidden sm:flex w-40">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="featured">Featured</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="price_low">Price: Low to High</SelectItem>
              <SelectItem value="price_high">Price: High to Low</SelectItem>
              <SelectItem value="sale">On Sale</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Desktop price range */}
        <div className="hidden sm:flex items-center gap-6 mb-6 p-4 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-3 flex-1">
            <Label className="whitespace-nowrap text-sm">Price:</Label>
            <Slider
              value={priceRange}
              onValueChange={(value) =>
                setPriceRange(value as [number, number])
              }
              min={0}
              max={maxPrice}
              step={1}
              className="max-w-xs"
            />
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              ₹{priceRange[0]} - ₹{priceRange[1]}
            </span>
          </div>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          <Badge
            variant="outline"
            className={`cursor-pointer rounded-full px-4 py-1 text-xs font-medium border transition-colors
              ${selectedCategory === "all"
                ? "bg-orange-500 text-white border-orange-500"
                : "bg-transparent text-orange-400 border-orange-400 hover:bg-orange-500/10"
              }
            `}
            onClick={() => setSelectedCategory("all")}
          >
            All
          </Badge>

          {categories.map((cat) => {
            const isActive = selectedCategory === String(cat.id);
            return (
              <Badge
                key={cat.id}
                variant="outline"
                className={`cursor-pointer rounded-full px-4 py-1 text-xs font-medium border transition-colors
                  ${isActive
                    ? "bg-orange-500 text-white border-orange-500"
                    : "bg-transparent text-orange-400 border-orange-400 hover:bg-orange-500/10"
                  }
                `}
                onClick={() => setSelectedCategory(String(cat.id))}
              >
                {cat.name}
              </Badge>
            );
          })}
        </div>

        {/* Count */}
        <p className="text-sm text-muted-foreground mb-4">
          {sortedProducts.length || 0} products found
        </p>

        {error && (
          <div className="p-4 mb-4 text-sm text-red-500 bg-red-50 rounded-lg">
            Error loading products: {(error as Error).message}
          </div>
        )}

        {/* Products grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {isLoading
            ? Array(10)
              .fill(0)
              .map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-square" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </Card>
              ))
            : sortedProducts.map((product) => {
              const price = toNumber(product.price);
              const salePrice = getSalePrice(product);
              const packSize = getPackSize(product); // NEW

              return (
                <ProductCard
                  key={String(product.id)}
                  id={String(product.id)}
                  name={product.name}
                  price={price}
                  salePrice={salePrice}
                  image={product.image}
                  unit={product.unit || null}
                  packSize={packSize} // NEW
                  isFeatured={
                    typeof product.is_featured === "boolean"
                      ? product.is_featured
                      : product.is_featured === 1
                  }
                />
              );
            })}
        </div>

        {sortedProducts.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No products found</p>
            <Button variant="link" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}