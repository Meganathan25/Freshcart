// src/pages/driver/DriverApp.tsx

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Truck, Package, MapPin, Navigation, LogOut, Check, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/api";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
}

interface Order {
  id: number;
  order_number: string;
  status: string;
  delivery_address_text: string | null;
  order_items: OrderItem[];
}

interface DriverLocation {
  driver_id: number;
  is_online: boolean;
  latitude: number;
  longitude: number;
  updated_at: string | null;
}

export default function DriverApp() {
  const { user, signOut, isDriver, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isOnline, setIsOnline] = useState(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const locationWatchId = useRef<number | null>(null);

  // Redirect if not auth or not driver
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/shop/auth");
      } else if (!isDriver) {
        navigate("/shop");
      }
    }
  }, [user, isDriver, authLoading, navigate]);

  // Fetch driver status (online + last location)
  const { data: driverLocation } = useQuery<DriverLocation | null>({
    queryKey: ["driver-status", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const res = await fetch(
        `${API_BASE_URL}/driver_status.php?driver_id=${encodeURIComponent(user.id)}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to fetch driver status");
      }
      return json.data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (driverLocation) setIsOnline(!!driverLocation.is_online);
  }, [driverLocation]);

  // Fetch assigned orders
  const { data: orders, isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ["driver-orders", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const res = await fetch(
        `${API_BASE_URL}/driver_orders.php?driver_id=${encodeURIComponent(user.id)}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to fetch orders");
      }
      return json.data || [];
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  // ========== LOCATION HELPERS ==========

  const sendLocationToServer = async (
    latitude: number,
    longitude: number,
    options: { showToast?: boolean } = {}
  ) => {
    if (!user) return;

    try {
      const res = await fetch(`${API_BASE_URL}/drivers/update_location.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driver_id: user.id, latitude, longitude }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update location");
      }

      if (options.showToast) toast({ title: "Location updated" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const updateLocation = async () => {
    if (!user || !navigator.geolocation) return;

    setIsUpdatingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await sendLocationToServer(position.coords.latitude, position.coords.longitude, {
          showToast: true,
        });
        setIsUpdatingLocation(false);
      },
      () => {
        setIsUpdatingLocation(false);
        toast({ title: "Could not get location", variant: "destructive" });
      }
    );
  };

  const startLocationWatch = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your device/browser does not support location.",
        variant: "destructive",
      });
      return;
    }

    if (locationWatchId.current !== null) return;

    const id = navigator.geolocation.watchPosition(
      (position) => {
        sendLocationToServer(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.error("Geolocation error", error);
        toast({
          title: "Location error",
          description: error.message,
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );

    locationWatchId.current = id;
  };

  const stopLocationWatch = () => {
    if (locationWatchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(locationWatchId.current);
      locationWatchId.current = null;
    }
  };

  useEffect(() => {
    if (isOnline) startLocationWatch();
    else stopLocationWatch();

    return () => stopLocationWatch();
  }, [isOnline]);

  // ========== ONLINE/OFFLINE TOGGLE ==========

  const toggleOnlineMutation = useMutation<void, Error, boolean>({
    mutationFn: async (online: boolean) => {
      if (!user) return;
      const res = await fetch(`${API_BASE_URL}/driver_toggle_online.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driver_id: user.id, online }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update online status");
      }
    },
    onSuccess: (_, online) => {
      setIsOnline(online);
      toast({ title: online ? "You're now online" : "You're now offline" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // ========== ORDER MUTATIONS ==========

  const deliverMutation = useMutation<void, Error, string>({
    mutationFn: async (orderId: string) => {
      const res = await fetch(`${API_BASE_URL}/mark_delivered.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to mark as delivered");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-orders"] });
      toast({ title: "Order marked as delivered!" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const startDeliveryMutation = useMutation<void, Error, string>({
    mutationFn: async (orderId: string) => {
      const res = await fetch(`${API_BASE_URL}/start_delivery.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to start delivery");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-orders"] });
      toast({ title: "Delivery started!" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // ✅ NEW: cancel order mutation
  const cancelOrderMutation = useMutation<void, Error, string>({
    mutationFn: async (orderId: string) => {
      if (!user) throw new Error("Not logged in");

      const res = await fetch(`${API_BASE_URL}/drivers/cancel_order.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: Number(orderId),
          driver_id: user.id,
          reason: "Cancelled by driver",
        }),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Failed to cancel order");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-orders"] });
      toast({ title: "Order cancelled" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // ========== RENDER ==========

  if (authLoading) return null;
  if (!user || !isDriver) return null;

  return (
    <div className="min-h-screen bg-categories-abstract">
      <header className="bg-background/90 backdrop-blur border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                <Truck className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-semibold">QuickCart Driver</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm">{isOnline ? "Online" : "Offline"}</span>
                <Switch
                  checked={isOnline}
                  onCheckedChange={(checked) => toggleOnlineMutation.mutate(!!checked)}
                />
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={async () => {
                  await signOut();
                  navigate("/shop/auth");
                }}
              >
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-4">
        <Button
          className="w-full rounded-full border-0 text-sm font-medium shadow-md
                     bg-gradient-to-r from-yellow-300 via-orange-300 to-pink-500
                     text-slate-800 hover:brightness-105
                     disabled:opacity-60 disabled:cursor-not-allowed"
          onClick={updateLocation}
          disabled={isUpdatingLocation || !isOnline}
        >
          <Navigation className="mr-2 h-4 w-4" />
          {isUpdatingLocation ? "Updating..." : "Update My Location"}
        </Button>

        <h2 className="text-lg font-semibold">Assigned Orders ({orders?.length || 0})</h2>

        {ordersLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !orders || orders.length === 0 ? (
          <Card className="border-none bg-white/70">
            <CardContent className="py-8 text-center">
              <Package className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No orders assigned</p>
            </CardContent>
          </Card>
        ) : (
          orders.map((order) => (
            <Card
              key={order.id}
              className="border-none bg-gradient-to-r from-emerald-100 via-amber-100 to-indigo-100"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{order.order_number}</CardTitle>
                  <Badge
                    variant={order.status === "out_for_delivery" ? "default" : "secondary"}
                  >
                    {order.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <p>{order.delivery_address_text || "No address"}</p>
                  </div>

                  {order.delivery_address_text && (
                    <div className="mt-1">
                      <iframe
                        title={`Order ${order.order_number} destination`}
                        width="100%"
                        height="200"
                        style={{ border: 0 }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        src={`https://www.google.com/maps?q=${encodeURIComponent(
                          order.delivery_address_text
                        )}&z=16&output=embed`}
                      />
                    </div>
                  )}
                </div>

                <Separator />

                <div className="text-sm">
                  <p className="font-medium mb-1">Items:</p>
                  {order.order_items?.map((item) => (
                    <p key={item.id} className="text-muted-foreground">
                      {item.quantity}x {item.product_name}
                    </p>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  {/* Cancel button (disable if already delivered/cancelled) */}
                  <Button
                    variant="destructive"
                    className="w-40"
                    disabled={order.status === "delivered" || order.status === "cancelled" || cancelOrderMutation.isPending}
                    onClick={() => {
                      const ok = window.confirm(`Cancel order ${order.order_number}?`);
                      if (!ok) return;
                      cancelOrderMutation.mutate(String(order.id));
                    }}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>

                  {order.status !== "out_for_delivery" ? (
                    <Button
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                      onClick={() => startDeliveryMutation.mutate(String(order.id))}
                      disabled={startDeliveryMutation.isPending}
                    >
                      <Truck className="mr-2 h-4 w-4" />
                      Start Delivery
                    </Button>
                  ) : (
                    <Button
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                      onClick={() => deliverMutation.mutate(String(order.id))}
                      disabled={deliverMutation.isPending}
                    >
                      <Check className="mr-2 h-4 w-4" />
                      Mark Delivered
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </main>
    </div>
  );
}