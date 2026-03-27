// src/pages/store/Checkout.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { formatCurrency } from "@/lib/currency";

interface Driver {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  driver_location: {
    is_online: boolean;
    last_updated: string;
    latitude: number;
    longitude: number;
  } | null;
  active_orders: number;
}

type CartItem = {
  id: number;
  name: string;
  price: number | string;
  quantity: number;
};

export default function Checkout() {
  const { items, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    notes: "",
  });

  const [geoLocation, setGeoLocation] = useState<{ lat: number; lng: number } | null>(
    null
  );

  const [showSignInMessage, setShowSignInMessage] = useState(false);

  // Redirect if cart empty
  useEffect(() => {
    if (items.length === 0) navigate("/shop/cart");
  }, [items.length, navigate]);

  // Calculate subtotal from cart items
  const subtotal = (items as CartItem[]).reduce((sum, item) => {
    const price = typeof item.price === "number" ? item.price : Number(item.price || 0);
    return sum + price * item.quantity;
  }, 0);

  // Delivery fee in INR (₹40 if there are items)
  const deliveryFee = items.length > 0 ? 40 : 0;

  // Grand total (numeric INR)
  const grandTotal = subtotal + deliveryFee;

  // Load drivers created in admin
  const {
    data: drivers = [],
    isLoading: driversLoading,
    isError: driversError,
    error: driversErr,
  } = useQuery<Driver[]>({
    queryKey: ["checkout-drivers"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load drivers");
      return (await res.json()) as Driver[];
    },
  });

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your browser/device does not support location.",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setGeoLocation({ lat: latitude, lng: longitude });

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { "User-Agent": "quickcart-app" } }
          );
          const json = await res.json();
          const addr = json.address || {};

          const streetParts: string[] = [];
          if (addr.building) streetParts.push(addr.building);
          if (addr.house_number || addr.road) {
            streetParts.push([addr.house_number, addr.road].filter(Boolean).join(" "));
          }
          if (addr.neighbourhood) streetParts.push(addr.neighbourhood);
          if (addr.suburb) streetParts.push(addr.suburb);

          const line1 =
            streetParts.join(", ") ||
            json.display_name ||
            `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

          const city =
            addr.city ||
            addr.town ||
            addr.village ||
            addr.suburb ||
            addr.state_district ||
            addr.state ||
            "";

          const line2 = [city, addr.state, addr.postcode, addr.country]
            .filter(Boolean)
            .join(", ");

          setFormData((prev) => ({
            ...prev,
            addressLine1: line1,
            addressLine2: line2 || prev.addressLine2,
            city: city || prev.city,
          }));

          toast({
            title: "Location detected",
            description: "Address filled from your current location.",
          });
        } catch (err) {
          console.error("Reverse geocode failed", err);
          setFormData((prev) => ({
            ...prev,
            addressLine1: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
          }));
          toast({
            title: "Location detected",
            description:
              "Using coordinates because address lookup failed. You can edit it.",
          });
        }
      },
      (error) => {
        console.error("Geolocation error", error);
        toast({
          title: "Could not get location",
          description: error.message,
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      setShowSignInMessage(true);
      toast({
        title: "Please sign in",
        description: "You need to sign in to place an order",
        variant: "destructive",
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to your cart",
        variant: "destructive",
      });
      navigate("/shop/cart");
      return;
    }

    if (!selectedDriverId) {
      toast({
        title: "Select a driver",
        description: "Please choose a delivery driver for this order.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    const deliveryAddressParts = [formData.addressLine1, formData.addressLine2, formData.city]
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const deliveryAddressText =
      deliveryAddressParts.length > 0 ? deliveryAddressParts.join(", ") : null;

    // IMPORTANT: Build items payload for PHP
    const orderItems = (items as CartItem[]).map((item) => {
      const price = typeof item.price === "number" ? item.price : Number(item.price || 0);
      const lineTotal = price * item.quantity;

      return {
        product_id: item.id,
        product_name: item.name,
        product_price: price,
        quantity: item.quantity,
        total: lineTotal,
      };
    });

    const payload = {
      user_id: user.id,
      driver_id: Number(selectedDriverId),
      delivery_address_text: deliveryAddressText,
      delivery_fee: deliveryFee, // backend should add this to total
      total: grandTotal, // optional (backend may recompute)
      items: orderItems, // REQUIRED by your PHP
      // optional extras (backend can ignore)
      customer_name: formData.fullName,
      customer_phone: formData.phone,
      notes: formData.notes,
    };

    try {
      const res = await fetch(`${API_BASE_URL}/orders/create_order.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to create order");
      }

      const driver = drivers.find((d) => d.id === selectedDriverId);

      clearCart();
      toast({
        title: "Order placed successfully!",
        description: `Order #${json.order_number} assigned to ${driver?.full_name || "driver"
          }.`,
      });

      navigate("/shop/orders");
    } catch (error: any) {
      toast({
        title: "Failed to place order",
        description: error?.message || "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // If cart empty, do not render checkout UI (redirect happens in useEffect)
  if (items.length === 0) return null;

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Delivery Details + Items */}
            <div className="lg:col-span-2 space-y-6">
              {/* Delivery Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Delivery Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="addressLine1">Street Address *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="addressLine1"
                        className="flex-1"
                        value={formData.addressLine1}
                        onChange={(e) =>
                          setFormData({ ...formData, addressLine1: e.target.value })
                        }
                        placeholder="House number, street name"
                        required
                      />
                      <Button type="button" variant="outline" onClick={handleUseCurrentLocation}>
                        Use my location
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="addressLine2">Apartment, Suite, etc.</Label>
                    <Input
                      id="addressLine2"
                      value={formData.addressLine2}
                      onChange={(e) =>
                        setFormData({ ...formData, addressLine2: e.target.value })
                      }
                      placeholder="Optional"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Delivery Instructions</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Leave at door, ring doorbell, etc."
                      rows={3}
                    />
                  </div>

                  {geoLocation && (
                    <div className="mt-2">
                      <Label className="text-xs text-muted-foreground">Location preview</Label>
                      <div className="mt-1">
                        <iframe
                          title="Delivery location map"
                          width="100%"
                          height="250"
                          style={{ border: 0 }}
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          src={`https://www.google.com/maps?q=${geoLocation.lat},${geoLocation.lng}&z=16&output=embed`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Driver selection */}
                  <div className="space-y-2">
                    <Label>Assign Driver *</Label>
                    {driversError && (
                      <p className="text-sm text-red-500">
                        Failed to load drivers: {(driversErr as Error).message}
                      </p>
                    )}
                    <Select value={selectedDriverId} onValueChange={setSelectedDriverId}>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={driversLoading ? "Loading drivers..." : "Select driver"}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {drivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {driver.full_name || driver.email || "Driver"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {drivers.length === 0 && !driversLoading && !driversError && (
                      <p className="text-xs text-muted-foreground">
                        No drivers created yet. Create drivers in the admin Drivers page.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Order Items */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Items ({items.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(items as CartItem[]).map((item) => {
                      const price =
                        typeof item.price === "number" ? item.price : Number(item.price || 0);
                      const lineTotal = price * item.quantity;

                      return (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span>
                            {item.quantity}x {item.name}
                          </span>
                          <span>{formatCurrency(lineTotal)}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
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

                  {showSignInMessage && (
                    <p className="text-sm text-muted-foreground">
                      Please sign in to complete your order
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isSubmitting || driversLoading}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      <>Place Order • {formatCurrency(grandTotal)}</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </StoreLayout>
  );
}