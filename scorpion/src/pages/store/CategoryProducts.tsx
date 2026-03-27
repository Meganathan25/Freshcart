// src/pages/store/CategoryProducts.tsx
import { useParams, Link } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { API_BASE_URL } from "@/lib/api";

interface Category {
  id: number;
  name: string;
  image: string;
  description?: string | null; // not in DB now, kept for future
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

export default function CategoryProducts() {
  const { id } = useParams<{ id: string }>();

  // Load all categories to get the current category name
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useQuery<Category[]>({
    queryKey: ["category-details"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/categories/get_categories.php`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load categories");
      }
      return json.data as Category[];
    },
  });

  const category = categories.find((c) => String(c.id) === String(id));

  // Load products for this category (by category_id)
  const {
    data: products = [],
    isLoading: productsLoading,
    error: productsError,
  } = useQuery<Product[]>({
    queryKey: ["category-products", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/products/get_products.php?category_id=${id}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load products");
      }
      return json.data as Product[];
    },
  });

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Back link */}
        <Button variant="ghost" asChild className="mb-4">
          <Link to="/shop/categories">
            <ChevronLeft className="mr-2 h-4 w-4" />
            All Categories
          </Link>
        </Button>

        {/* Category header */}
        <div className="mb-8">
          {categoriesLoading ? (
            <Skeleton className="h-8 w-48" />
          ) : (
            <h1 className="text-3xl font-bold">
              {category ? category.name : "Category"}
            </h1>
          )}
          {categoriesError && (
            <p className="text-sm text-red-500 mt-2">
              Failed to load category info: {(categoriesError as Error).message}
            </p>
          )}
        </div>

        {/* Products grid */}
        {productsError && (
          <p className="text-sm text-red-500 mb-4">
            Failed to load products: {(productsError as Error).message}
          </p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {productsLoading
            ? Array(8)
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
            : products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                price={Number(product.price)}
                salePrice={
                  product.sale_price !== undefined &&
                    product.sale_price !== null
                    ? Number(product.sale_price)
                    : null
                }
                imageUrl={product.image || null}
                unit={product.unit || ""}
                isFeatured={
                  typeof product.is_featured === "boolean"
                    ? product.is_featured
                    : product.is_featured === 1
                }
              />
            ))}
        </div>

        {!productsLoading && products.length === 0 && !productsError && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No products in this category
            </p>
          </div>
        )}

        {/* Optional: back to home */}
        <div className="mt-8 flex justify-center">
          <Button asChild variant="outline">
            <Link to="/shop">
              Back to Home <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </StoreLayout>
  );
}