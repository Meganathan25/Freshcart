// src/pages/store/StoreShop.tsx

import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { formatCurrency } from "@/lib/utils"; // if you don't have this, we can inline
import { StoreLayout } from "@/components/store/StoreLayout"; // or whatever layout you use
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Product {
    id: number;
    name: string;
    price: number;
    image: string | null;
    unit: string;
    stock_quantity: number;
    category_name?: string;
}

export default function StoreShop() {
    const {
        data: products = [],
        isLoading,
        error,
    } = useQuery<Product[]>({
        queryKey: ["shop-all-products"],
        queryFn: async () => {
            const res = await fetch(
                `${API_BASE_URL}/products/get_products.php`,
                {
                    headers: { Accept: "application/json" },
                }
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
            <section className="py-6 md:py-8">
                <div className="container mx-auto px-4">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">
                                Shop
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Browse all available products
                            </p>
                        </div>
                        {/* Optional: show count */}
                        <Badge variant="outline">
                            {products.length} products
                        </Badge>
                    </div>

                    {isLoading && (
                        <p className="text-muted-foreground">Loading products...</p>
                    )}

                    {error && (
                        <p className="text-sm text-red-600">
                            {(error as Error).message}
                        </p>
                    )}

                    {!isLoading && !error && products.length === 0 && (
                        <p className="text-muted-foreground">No products found.</p>
                    )}

                    {!isLoading && !error && products.length > 0 && (
                        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                            {products.map((product) => (
                                <article
                                    key={product.id}
                                    className="flex flex-col rounded-xl border bg-card text-card-foreground shadow-sm overflow-hidden"
                                >
                                    {product.image ? (
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="h-40 w-full object-cover"
                                        />
                                    ) : (
                                        <div className="h-40 w-full bg-muted flex items-center justify-center text-muted-foreground text-sm">
                                            No image
                                        </div>
                                    )}

                                    <div className="flex flex-1 flex-col p-3 space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <h2 className="font-medium truncate">
                                                {product.name}
                                            </h2>
                                            <Badge variant="outline">
                                                {product.unit || "piece"}
                                            </Badge>
                                        </div>

                                        {product.category_name && (
                                            <p className="text-xs text-muted-foreground">
                                                {product.category_name}
                                            </p>
                                        )}

                                        <div className="mt-auto flex items-center justify-between pt-2">
                                            <p className="font-semibold">
                                                ${product.price.toFixed(2)}
                                            </p>
                                            <Button size="sm" variant="outline">
                                                Add to Cart
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </StoreLayout>
    );
}