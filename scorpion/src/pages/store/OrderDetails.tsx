// src/pages/store/OrderDetails.tsx
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, Truck } from "lucide-react";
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
}

interface DriverLocation {
  latitude: number;
  longitude: number;
  updated_at: string;
  driver_name: string;
  driver_phone: string;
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

export default function OrderDetails() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();

  const orderId = Number(id);
  const trackRequested = searchParams.get("track") === "1";

  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  if (Number.isNaN(orderId)) {
    return (
      <StoreLayout>
        <div className="container mx-auto px-4 py-8">
          <p className="text-red-500">Invalid order ID.</p>
          <div className="mt-4">
            <Button asChild variant="outline">
              <Link to="/shop/orders">Back to My Orders</Link>
            </Button>
          </div>
        </div>
      </StoreLayout>
    );
  }

  const { data: orders = [], isLoading, error } = useQuery<Order[]>({
    queryKey: ["orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];

      const res = await fetch(`${API_BASE_URL}/orders/get_orders.php?user_id=${user.id}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to fetch orders");
      }

      return json.data as Order[];
    },
  });

  const order = orders.find((o) => o.id === orderId);

  const handleTrackClick = useCallback(async () => {
    if (!order) return;

    setIsTrackingLoading(true);
    setTrackingError(null);

    try {
      const res = await fetch(
        `${API_BASE_URL}/tracking/get_order_driver_location.php?order_id=${order.id}`
      );
      const json = await res.json();

      if (!res.ok || !json.success) {
        setDriverLocation(null);
        setTrackingError(json.message || "Failed to load driver location");
        return;
      }

      setDriverLocation({
        latitude: json.latitude,
        longitude: json.longitude,
        updated_at: json.updated_at,
        driver_name: json.driver_name,
        driver_phone: json.driver_phone,
      });
    } catch (e: any) {
      setDriverLocation(null);
      setTrackingError(e?.message || "Network error");
    } finally {
      setIsTrackingLoading(false);
    }
  }, [order]);

  // Auto-track when opened from notification: /shop/order/:id?track=1
  useEffect(() => {
    if (!order) return;
    const status = String(order.status);

    if (trackRequested && status === "out_for_delivery") {
      handleTrackClick();
    }
  }, [trackRequested, order, handleTrackClick]);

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

  if (isLoading) {
    return (
      <StoreLayout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-40 w-full" />
        </div>
      </StoreLayout>
    );
  }

  if (error) {
    return (
      <StoreLayout>
        <div className="container mx-auto px-4 py-8">
          <p className="text-red-500">Failed to load orders</p>
          <div className="mt-4">
            <Button asChild variant="outline">
              <Link to="/shop/orders">Back to My Orders</Link>
            </Button>
          </div>
        </div>
      </StoreLayout>
    );
  }

  if (!order) {
    return (
      <StoreLayout>
        <div className="container mx-auto px-4 py-8">
          <p className="text-sm text-slate-600">Order not found.</p>
          <div className="mt-4">
            <Button asChild variant="outline">
              <Link to="/shop/orders">Back to My Orders</Link>
            </Button>
          </div>
        </div>
      </StoreLayout>
    );
  }

  const status = String(order.status);
  const isCancelled = status === "cancelled";
  const currentStep = getStepIndex(status);

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">Order Details</h1>
            <p className="text-sm text-slate-500">
              Order <span className="font-semibold">{order.order_number}</span>
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/shop/orders">Back to My Orders</Link>
          </Button>
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wide">Placed on</div>
                <div className="font-semibold text-slate-900">
                  {format(new Date(order.created_at), "dd MMM yyyy, h:mm a")}
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-500 uppercase tracking-wide">Total</div>
                <div className="font-semibold text-slate-900">
                  ${Number(order.total).toFixed(2)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className={getStatusColor(status)}>{status.replace(/_/g, " ")}</Badge>

                {status === "delivered" ? (
                  <Package className="text-emerald-500" />
                ) : (
                  <button
                    type="button"
                    onClick={handleTrackClick}
                    className="p-1 rounded hover:bg-slate-100"
                    title="Track delivery"
                  >
                    <Truck className="text-sky-500" />
                  </button>
                )}
              </div>

              <div className="text-xs text-slate-600">
                Current status:{" "}
                <span className="font-semibold uppercase text-emerald-600">
                  {status.replace(/_/g, " ")}
                </span>
              </div>
            </div>

            {!isCancelled && (
              <div className="mt-4">
                <div className="flex items-center justify-between space-x-2">
                  {STATUS_STEPS.map((step, index) => {
                    const isDone = index <= currentStep;
                    const label = step.replace(/_/g, " ");

                    return (
                      <div key={step} className="flex-1 flex flex-col items-center">
                        <div
                          className={`h-1.5 w-full rounded-full ${isDone ? "bg-emerald-500" : "bg-slate-200"
                            }`}
                        />
                        <div
                          className={`mt-1 text-[10px] uppercase tracking-wide text-center ${isDone ? "text-emerald-600 font-semibold" : "text-slate-400"
                            }`}
                        >
                          {label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {isCancelled && (
              <div className="mt-4 text-xs text-red-600 font-semibold">
                This order was cancelled.
              </div>
            )}

            {isTrackingLoading && (
              <div className="mt-4 text-xs text-slate-500">Loading driver location…</div>
            )}

            {trackingError && <div className="mt-4 text-xs text-red-600">{trackingError}</div>}

            {driverLocation && (
              <Card className="mt-4">
                <CardContent className="p-4 space-y-2">
                  <div className="text-sm font-semibold">Driver location</div>
                  <div className="text-xs text-slate-600">
                    {driverLocation.driver_name} ({driverLocation.driver_phone})
                    <br />
                    Last update:{" "}
                    {format(new Date(driverLocation.updated_at), "dd MMM yyyy, h:mm a")}
                  </div>

                  <div className="mt-2">
                    <iframe
                      title="Driver location map"
                      width="100%"
                      height="250"
                      style={{ border: 0 }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://www.google.com/maps?q=${driverLocation.latitude},${driverLocation.longitude}&z=15&output=embed`}
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>
    </StoreLayout>
  );
}