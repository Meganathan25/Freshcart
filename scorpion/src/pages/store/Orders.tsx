// src/pages/store/Orders.tsx
import { Link } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, ChevronRight, Truck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { API_BASE_URL } from "@/lib/api";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

interface Order {
  id: number;
  order_number: string;
  created_at: string;
  total: number | string;
  status: OrderStatus | string;
  items_count?: number; // returned by user-orders.php
}

const getStatusColor = (status: string) => {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-blue-100 text-blue-700",
    preparing: "bg-blue-100 text-blue-700",
    out_for_delivery: "bg-primary/10 text-primary",
    delivered: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };
  return map[status] || "";
};

const STATUS_STEPS: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

const getStepIndex = (status: string): number => {
  const idx = STATUS_STEPS.indexOf(status as OrderStatus);
  return idx === -1 ? 0 : idx;
};

export default function Orders() {
  const { user } = useAuth();

  const {
    data: orders = [],
    isLoading,
    error,
  } = useQuery<Order[]>({
    queryKey: ["orders", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      if (!user?.id) return [];

      // Make sure this endpoint exists under API_BASE_URL
      const url = `${API_BASE_URL}/user-orders.php?user_id=${user.id}`;

      const res = await fetch(url, { method: "GET" });
      const json = await res.json();

      // user-orders.php returns: { success:false, error:"..." }
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to fetch orders");
      }

      // Ensure items_count is a number in the UI
      return (json.data ?? []).map((o: any) => ({
        id: Number(o.id),
        order_number: String(o.order_number),
        created_at: String(o.created_at),
        total: Number(o.total),
        status: String(o.status),
        items_count: Number(o.items_count ?? 0),
      })) as Order[];
    },
  });

  if (!user) {
    return (
      <StoreLayout>
        <div className="text-center py-20">
          <h2 className="text-xl font-bold mb-4">Login Required</h2>
          <Button asChild>
            <Link to="/shop/auth">Sign In</Link>
          </Button>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">My Orders</h1>

        {isLoading && <Skeleton className="h-40 w-full" />}

        {error && <p className="text-red-500">Failed to load orders</p>}

        {!isLoading && !error && orders.length === 0 && <p>No orders found</p>}

        {orders.map((order) => {
          const status = String(order.status);
          const isCancelled = status === "cancelled";
          const currentStep = getStepIndex(status);

          const itemsCount = Number(order.items_count ?? 0);

          return (
            <Link key={order.id} to={`/shop/order/${order.id}`}>
              <Card className="mb-4 hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-bold">{order.order_number}</p>

                      <p className="text-sm text-muted-foreground">
                        {format(new Date(order.created_at), "dd MMM yyyy")} •{" "}
                        {itemsCount} item{itemsCount === 1 ? "" : "s"}
                      </p>

                      <p className="font-semibold">
                        ${Number(order.total).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge className={getStatusColor(status)}>
                        {status.replace(/_/g, " ")}
                      </Badge>
                      {status === "delivered" ? <Package /> : <Truck />}
                      <ChevronRight className="text-slate-400" />
                    </div>
                  </div>

                  {/* Tracking bar */}
                  {!isCancelled && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between space-x-2">
                        {STATUS_STEPS.map((step, index) => {
                          const isDone = index <= currentStep;
                          const label = step.replace(/_/g, " ");

                          return (
                            <div
                              key={step}
                              className="flex-1 flex flex-col items-center"
                            >
                              <div
                                className={`h-1.5 w-full rounded-full ${isDone ? "bg-emerald-500" : "bg-slate-200"
                                  }`}
                              />
                              <div
                                className={`mt-1 text-[10px] uppercase tracking-wide text-center ${isDone
                                    ? "text-emerald-600 font-semibold"
                                    : "text-slate-400"
                                  }`}
                              >
                                {label}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-2 text-xs text-slate-600">
                        Current status:{" "}
                        <span className="font-semibold uppercase text-emerald-600">
                          {status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  )}

                  {isCancelled && (
                    <div className="mt-4 text-xs text-red-600 font-semibold">
                      This order was cancelled.
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}

        <div className="mt-8 flex justify-center">
          <Button asChild variant="outline">
            <Link to="/shop">Back to Home</Link>
          </Button>
        </div>
      </div>
    </StoreLayout>
  );
}