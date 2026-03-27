import { Link } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/currency";

export default function Cart() {
  const { items, updateQuantity, removeItem, totalPrice, clearCart } = useCart();

  const deliveryFee = items.length > 0 ? 40 : 0;
  const subtotal = totalPrice;
  const grandTotal = subtotal + deliveryFee;

  const heroBgUrl = `${import.meta.env.BASE_URL}shop/cart-hero-bg.svg`;

  if (items.length === 0) {
    return (
      <StoreLayout>
        <div
          className="min-h-[calc(100vh-4rem)]"
          style={{
            background:
              "radial-gradient(circle at center, #ffffff 0%, #fefce8 30%, #f9f871 60%, #d9f99d 100%)",
          }}
        >
          <div className="container mx-auto px-4 py-12 max-w-6xl">
            <div
              className="relative overflow-hidden rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.18)] border border-white/70"
              style={{
                backgroundImage: `url(${heroBgUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center top",
              }}
            >
              <div className="bg-white/86 backdrop-blur-md rounded-3xl">
                <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-emerald-200/40 blur-3xl" />
                <div className="pointer-events-none absolute -right-10 bottom-0 h-40 w-40 rounded-full bg-sky-200/40 blur-3xl" />

                <div className="relative grid gap-10 px-6 py-10 md:grid-cols-[auto,1fr] md:px-12 md:py-14 items-center">
                  <div className="flex items-center justify-center">
                    <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-400 shadow-lg ring-4 ring-white/70">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-emerald-500 shadow-inner animate-pulse">
                        <ShoppingBag className="h-10 w-10" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 md:space-y-4">
                    <Badge variant="outline" className="bg-emerald-50/80 border-emerald-100">
                      Empty cart
                    </Badge>
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
                      Your cart is feeling a little lonely
                    </h1>
                    <p className="max-w-xl text-sm md:text-base text-muted-foreground">
                      Discover fresh fruits, vegetables, and daily essentials at
                      the best prices.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Button size="lg" className="gap-2 bg-emerald-500 hover:bg-emerald-600" asChild>
                        <Link to="/shop/products">
                          Start shopping
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button variant="outline" size="lg" asChild>
                        <Link to="/shop/categories">Browse categories</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-4 rounded-2xl bg-white/95 p-4 shadow-sm md:grid-cols-3 border border-white/80">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                  1
                </div>
                <div>
                  <p className="text-sm font-medium">Browse products</p>
                  <p className="text-xs text-muted-foreground">
                    Explore fresh fruits, veggies and daily needs.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                  2
                </div>
                <div>
                  <p className="text-sm font-medium">Add to cart</p>
                  <p className="text-xs text-muted-foreground">
                    Choose quantities and see your total instantly.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                  3
                </div>
                <div>
                  <p className="text-sm font-medium">Relax &amp; receive</p>
                  <p className="text-xs text-muted-foreground">
                    Fast delivery straight to your doorstep.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              // ✅ FIX: use item.image, fallback to old saved key image_url
              const img = item.image ?? (item as any).image_url ?? null;

              return (
                <Card key={item.id}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {img ? (
                          <img
                            src={img}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              // fallback if URL is wrong
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ShoppingBag className="h-8 w-8 text-muted-foreground/30" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1">
                        <h3 className="font-medium">{item.name}</h3>
                        <p className="text-lg font-bold text-primary mt-1">
                          {formatCurrency(item.price)}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>

                        <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>

                          <span className="w-8 text-center font-medium">
                            {item.quantity}
                          </span>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            <Button variant="outline" onClick={clearCart}>
              Clear Cart
            </Button>
          </div>

          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery Fee</span>
                  <span>{formatCurrency(deliveryFee)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" size="lg" asChild>
                  <Link to="/shop/checkout">
                    Proceed to Checkout
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}