import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { API_BASE_URL } from "@/lib/api";

interface Category {
  id: number;
  name: string;
  image: string; // full URL from PHP API
}

export default function StoreCategories() {
  const {
    data: categories = [],
    isLoading,
    isError,
    error,
  } = useQuery<Category[]>({
    queryKey: ["store-categories-page"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/categories/get_categories.php`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Category API error");
      }

      // PHP already returns full URL in "image"
      return json.data as Category[];
    },
  });

  return (
    <StoreLayout>
      {/* Give ONLY this page the abstract background */}
      <div className="min-h-screen bg-categories-abstract">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-1">Shop by Category</h1>
              <p className="text-muted-foreground">
                Browse all available product categories
              </p>
            </div>

            {/* Back to Home – neon sparkling text on dark pill */}
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="rounded-full px-5 bg-neutral-900 border border-neutral-700 shadow-[0_0_12px_rgba(0,0,0,0.7)] animate-pulse hover:animate-none hover:bg-neutral-800"
            >
              <Link
                to="/shop"
                className="font-medium text-[#39ff14] hover:text-[#b4ffb4]"
                style={{
                  textShadow:
                    "0 0 6px rgba(57,255,20,0.9), 0 0 12px rgba(57,255,20,0.7), 0 0 20px rgba(57,255,20,0.5)",
                }}
              >
                Back to Home
              </Link>
            </Button>
          </div>

          {isError && (
            <p className="text-sm text-red-500 mb-4">
              Failed to load categories: {(error as Error).message}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {isLoading
              ? Array(8)
                .fill(0)
                .map((_, i) => (
                  <Card key={i}>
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
                  <Card className="overflow-hidden">
                    <div className="aspect-square relative bg-muted">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <CardContent className="p-3 text-center">
                      <p className="font-medium text-sm">{category.name}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
          </div>

          {!isLoading && categories.length === 0 && !isError && (
            <p className="mt-8 text-center text-muted-foreground">
              No categories found.
            </p>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}