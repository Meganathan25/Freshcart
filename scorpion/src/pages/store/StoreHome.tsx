// src/pages/store/StoreHome.tsx

import { Link, useNavigate } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Bike,
  ShieldCheck,
  Salad,
  Search,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect, FormEvent } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const API_BASE_URL = "http://localhost/quickcart-api";

interface Banner {
  id: number;
  title: string;
  image: string;
}

interface Category {
  id: number;
  name: string;
  image: string;
}

interface Product {
  id: number;
  name: string;
  price: number | string;
  sale_price?: number | string | null;
  image?: string | null;
  unit?: string | null;
  is_featured?: number | boolean;
}

export default function StoreHome() {
  const [currentBanner, setCurrentBanner] = useState(0);
  const [bannerSearch, setBannerSearch] = useState("");
  const navigate = useNavigate();

  const handleBannerSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = bannerSearch.trim();
    if (!q) return;
    navigate(`/shop/products?search=${encodeURIComponent(q)}`);
  };

  const {
    data: banners = [],
    isLoading: bannersLoading,
    isError: bannersError,
    error: bannersErr,
  } = useQuery<Banner[]>({
    queryKey: ["home-banners"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/banners/get_banners.php`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Banner API error");
      }
      return (json.data as any[]).map((b) => ({
        id: Number(b.id),
        title: b.title ?? "",
        image: (b.image ?? b.image_url) as string,
      }));
    },
  });

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    isError: categoriesError,
    error: categoriesErr,
  } = useQuery<Category[]>({
    queryKey: ["home-categories"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/categories/get_categories.php`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Category API error");
      }
      return json.data as Category[];
    },
  });

  const {
    data: featuredProducts = [],
    isLoading: productsLoading,
    isError: productsError,
    error: productsErr,
  } = useQuery<Product[]>({
    queryKey: ["home-featured-products"],
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/products/get_products.php?featured=1&limit=8`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Products API error");
      }
      return json.data as Product[];
    },
  });

  useEffect(() => {
    if (!banners || banners.length <= 1) return;
    const interval = setInterval(
      () => setCurrentBanner((prev) => (prev + 1) % banners.length),
      5000
    );
    return () => clearInterval(interval);
  }, [banners]);

  return (
    <StoreLayout>
      {/* OUTER BACKGROUND: whole home page uses black + golden pattern */}
      <div className="min-h-[calc(100vh-4rem)] bg-[#020617] bg-[url('/features-strip.svg')] bg-top bg-repeat-y">
        {/* Banner Carousel */}
        {bannersLoading && (
          <div className="h-48 md:h-72 lg:h-96 bg-muted animate-pulse" />
        )}

        {bannersError && (
          <div className="p-4 text-red-500 text-sm">
            Error loading banners: {(bannersErr as Error).message}
          </div>
        )}

        {!bannersLoading && !bannersError && banners.length > 0 && (
          <div className="relative overflow-hidden">
            <div
              className="flex transition-transform duration-500"
              style={{ transform: `translateX(-${currentBanner * 100}%)` }}
            >
              {banners.map((banner) => (
                <div key={banner.id} className="min-w-full">
                  <div className="relative h-48 md:h-72 lg:h-96">
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="w-full h-full object-cover"
                    />

                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent">
                      <div className="relative w-full h-full">
                        {/* LEFT: FRESH MEAT + description + Shop Now */}
                        <div className="absolute left-6 md:left-12 lg:left-20 top-1/2 -translate-y-1/2 max-w-xl text-left">
                          <h2 className="text-2xl md:text-4xl font-bold text-white mb-2">
                            {banner.title || "FRESH MEAT"}
                          </h2>
                          <Button
                            variant="secondary"
                            asChild
                            className="bg-amber-500 hover:bg-amber-600 text-white"
                          >
                            <Link to="/shop/products">
                              Shop Now
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                        </div>

                        {/* CENTER: Search bar */}
                        <form
                          onSubmit={handleBannerSearchSubmit}
                          className="absolute left-1/2 top-[62%] -translate-x-1/2 w-[90%] max-w-3xl flex bg-white/95 rounded-full shadow-lg overflow-hidden"
                        >
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                              type="text"
                              placeholder="Search for products (e.g. chicken, onion)..."
                              value={bannerSearch}
                              onChange={(e) =>
                                setBannerSearch(e.target.value)
                              }
                              className="pl-10 border-0 focus-visible:ring-0 text-slate-900"
                            />
                          </div>
                          <Button
                            type="submit"
                            className="rounded-l-none px-5 bg-emerald-500 hover:bg-emerald-600"
                          >
                            Search
                          </Button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {banners.length > 1 && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/60 hover:bg-white"
                  onClick={() =>
                    setCurrentBanner(
                      (prev) => (prev - 1 + banners.length) % banners.length
                    )
                  }
                >
                  <ChevronLeft className="h-6 w-6" />
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/60 hover:bg-white"
                  onClick={() =>
                    setCurrentBanner((prev) => (prev + 1) % banners.length)
                  }
                >
                  <ChevronRight className="h-6 w-6" />
                </Button>
              </>
            )}
          </div>
        )}

        {/* === Features strip === */}
        <section className="relative">
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative container mx-auto px-4 py-8 md:py-10">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                { icon: Bike, title: "Fast Delivery", desc: "Under 30 minutes" },
                {
                  icon: Salad,
                  title: "Fresh Everyday",
                  desc: "Quality guaranteed",
                },
                {
                  icon: ShieldCheck,
                  title: "Secure Payment",
                  desc: "100% protected",
                },
              ].map((feature, i) => (
                <div
                  key={i}
                  className="rounded-[30px] bg-gradient-to-r from-amber-400 via-amber-500 to-amber-300 px-1.5 py-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
                >
                  <div className="rounded-[26px] bg-white/95 px-6 py-4 flex items-start gap-3">
                    <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700 shadow-inner">
                      <feature.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {feature.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {feature.desc}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Categories */}
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Shop by Category</h2>
            <Button variant="ghost" asChild>
              <Link to="/shop/categories">
                View All <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {categoriesError && (
            <p className="text-sm text-red-400 mb-4">
              Error loading categories: {(categoriesErr as Error).message}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categoriesLoading
              ? Array(6)
                .fill(0)
                .map((_, i) => (
                  <Card key={i} className="bg-white/95">
                    <Skeleton className="aspect-square" />
                    <CardContent className="p-3">
                      <Skeleton className="h-4 w-3/4 mx-auto" />
                    </CardContent>
                  </Card>
                ))
              : categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/shop/category/${category.id}`}
                  className="group"
                >
                  <Card className="overflow-hidden bg-white">
                    <div className="aspect-square relative bg-muted">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <CardContent className="p-3 text-center">
                      <p className="font-medium text-sm text-slate-900">
                        {category.name}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>
        </div>

        {/* Featured Products */}
        <div className="container mx-auto px-4 py-8 pb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">
              Featured Products
            </h2>
            <Button variant="ghost" asChild>
              <Link to="/shop/products">
                View All <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>

          {productsError && (
            <p className="text-sm text-red-400 mb-4">
              Error loading products: {(productsErr as Error).message}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {productsLoading
              ? Array(8)
                .fill(0)
                .map((_, i) => (
                  <Card key={i} className="overflow-hidden bg-white/95">
                    <Skeleton className="aspect-square" />
                    <div className="p-4 space-y-2">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-6 w-1/2" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  </Card>
                ))
              : featuredProducts.map((product) => (
                <ProductCard
                  key={String(product.id)}
                  id={String(product.id)}
                  name={product.name}
                  price={Number(product.price)}
                  salePrice={
                    product.sale_price !== undefined &&
                      product.sale_price !== null
                      ? Number(product.sale_price)
                      : null
                  }
                  image={product.image || null}
                  unit={product.unit || ""}
                  isFeatured={
                    typeof product.is_featured === "boolean"
                      ? product.is_featured
                      : product.is_featured === 1
                  }
                />
              ))}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}