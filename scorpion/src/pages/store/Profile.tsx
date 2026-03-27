// src/pages/store/Profile.tsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { User, MapPin, Package, Loader2 } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

/* ============== TYPES ============== */

interface Address {
  id: number;
  label: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state?: string;
  postal_code?: string;
  is_default: boolean;
}

interface Order {
  id: number;
  order_number: string;
  status: string;
  total: number;
  created_at: string;
  items_count: number;
}

interface ProfileData {
  id: number;
  email: string;
  full_name: string | null;
  phone: string | null;
}

/* ============== API BASE ============== */

const API = "http://localhost/quickcart-api";

/** Helper: handles both `{ success, data }` and raw array JSON. */
async function fetchJsonData<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include" });
  const json = await res.json();
  if (!res.ok || (json && json.success === false)) {
    throw new Error(json?.message || "API error");
  }
  return (json.data ?? json) as T;
}

/* ============== COMPONENT ============== */

export default function Profile() {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Try both `id` and `user_id` for safety
  const userId: number | null =
    (user as any)?.id !== undefined
      ? Number((user as any).id)
      : (user as any)?.user_id !== undefined
        ? Number((user as any).user_id)
        : null;

  // redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/shop/auth");
    }
  }, [authLoading, user, navigate]);

  const [profileForm, setProfileForm] = useState({
    full_name: "",
    phone: "",
  });

  // for editing / adding address
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [editForm, setEditForm] = useState<Partial<Address> | null>(null);
  const [isNewAddress, setIsNewAddress] = useState(false);

  // geolocation for address dialog
  const [geoLocation, setGeoLocation] = useState<{ lat: number; lng: number } | null>(
    null
  );

  useEffect(() => {
    if (editingAddress) {
      setEditForm(editingAddress);
      setGeoLocation(null);
      setIsNewAddress(false);
    } else {
      setEditForm(null);
      setGeoLocation(null);
      setIsNewAddress(false);
    }
  }, [editingAddress]);

  /* ============ LOAD PROFILE FROM DB ============ */

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
    error: profileErr,
  } = useQuery<ProfileData>({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: () =>
      fetchJsonData<ProfileData>(`${API}/users/get-profile.php?user_id=${userId}`),
  });

  // When profile loads, sync form with DB values
  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
      });
    }
  }, [profile]);

  /* ============ ADDRESSES ============ */

  const {
    data: addresses = [],
    isLoading: addressesLoading,
    isError: addressesError,
    error: addressesErr,
  } = useQuery<Address[]>({
    queryKey: ["addresses", userId],
    enabled: !!userId,
    queryFn: async () => {
      type AddressApi = Omit<Address, "is_default"> & {
        is_default: boolean | 0 | 1 | "0" | "1" | null;
      };

      const raw = await fetchJsonData<AddressApi[]>(
        `${API}/addresses/list.php?user_id=${userId}`
      );

      // normalize is_default to boolean
      return raw.map((a) => ({
        ...a,
        is_default: !!a.is_default,
      })) as Address[];
    },
  });

  /* ============ ORDERS ============ */

  const {
    data: orders = [],
    isLoading: ordersLoading,
    isError: ordersError,
    error: ordersErr,
  } = useQuery<Order[]>({
    queryKey: ["orders", userId],
    enabled: !!userId,
    queryFn: () =>
      fetchJsonData<Order[]>(`${API}/orders/my-orders.php?user_id=${userId}`),
  });

  /* ============ UPDATE PROFILE ============ */

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API}/users/update-profile.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...profileForm,
          user_id: userId, // so PHP knows which user to update
        }),
      });
      const json = await res.json();
      if (!res.ok || (json && json.success === false)) {
        throw new Error(json?.message || "Failed to update profile");
      }
      return json;
    },
    onSuccess: () => {
      toast({ title: "Profile updated" });
      queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err?.message || "Something went wrong.",
      });
    },
  });

  /* ============ UPDATE / ADD ADDRESS ============ */

  const updateAddressMutation = useMutation({
    mutationFn: async (payload: {
      id?: number;
      user_id: number;
      label: string;
      address_line1: string;
      address_line2?: string;
      city: string;
      state?: string;
      postal_code?: string;
      is_default?: boolean;
    }) => {
      const res = await fetch(`${API}/addresses/update.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...payload,
          is_default: payload.is_default ? 1 : 0, // PHP expects 0/1
        }),
      });
      const json = await res.json();
      if (!res.ok || (json && json.success === false)) {
        throw new Error(json?.message || "Failed to update address");
      }
      return json;
    },
    onSuccess: () => {
      toast({ title: isNewAddress ? "Address added" : "Address updated" });
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
      setEditingAddress(null);
      setIsNewAddress(false);
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err?.message || "Something went wrong.",
      });
    },
  });

  const handleSaveAddress = (makeDefault: boolean) => {
    if (!editForm || !userId) return;

    updateAddressMutation.mutate({
      ...(isNewAddress || !editingAddress ? {} : { id: editingAddress!.id }),
      user_id: userId,
      label: editForm.label ?? "",
      address_line1: editForm.address_line1 ?? "",
      address_line2: editForm.address_line2 ?? "",
      city: editForm.city ?? "",
      state: editForm.state ?? "",
      postal_code: editForm.postal_code ?? "",
      is_default: makeDefault || !!editingAddress?.is_default,
    });
  };

  /* ============ SET DEFAULT ADDRESS ============ */

  const setDefaultAddressMutation = useMutation({
    mutationFn: async (addr: Address) => {
      if (!userId) throw new Error("Missing user id");
      const res = await fetch(`${API}/addresses/update.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          id: addr.id,
          user_id: userId,
          label: addr.label,
          address_line1: addr.address_line1,
          address_line2: addr.address_line2 ?? "",
          city: addr.city,
          state: addr.state ?? "",
          postal_code: addr.postal_code ?? "",
          is_default: 1,
        }),
      });
      const json = await res.json();
      if (!res.ok || (json && json.success === false)) {
        throw new Error(json?.message || "Failed to set default address");
      }
      return json;
    },
    onSuccess: () => {
      toast({ title: "Default address updated" });
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: err?.message || "Something went wrong.",
      });
    },
  });

  /* ============ DELETE ADDRESS ============ */

  const deleteAddressMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API}/addresses/delete-address.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok || (json && json.success === false)) {
        throw new Error(json?.message || "Failed to remove address");
      }
      return json;
    },
    onSuccess: () => {
      toast({ title: "Address removed" });
      queryClient.invalidateQueries({ queryKey: ["addresses", userId] });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Remove failed",
        description: err?.message || "Something went wrong.",
      });
    },
  });

  const handleRemoveAddress = (id: number) => {
    const ok = window.confirm("Are you sure you want to remove this address?");
    if (!ok) return;
    deleteAddressMutation.mutate(id);
  };

  /* ============ GEOLOCATION FOR ADDRESS DIALOG ============ */

  const handleUseCurrentLocationForAddress = () => {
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
            {
              headers: {
                "User-Agent": "quickcart-app",
              },
            }
          );
          const json = await res.json();
          const addr = json.address || {};

          const streetParts: string[] = [];
          if (addr.building) streetParts.push(addr.building);
          if (addr.house_number || addr.road) {
            streetParts.push(
              [addr.house_number, addr.road].filter(Boolean).join(" ")
            );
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

          const state = addr.state || addr.state_district || "";

          const postal = addr.postcode || "";

          const line2 = [city, addr.state, addr.postcode, addr.country]
            .filter(Boolean)
            .join(", ");

          setEditForm((prev) =>
            prev
              ? {
                ...prev,
                address_line1: line1,
                address_line2: line2 || prev.address_line2,
                city: city || prev.city,
                state: state || prev.state,
                postal_code: postal || prev.postal_code,
              }
              : prev
          );

          toast({
            title: "Location detected",
            description: "Address filled from your current location.",
          });
        } catch (err) {
          console.error("Reverse geocode failed", err);
          setEditForm((prev) =>
            prev
              ? {
                ...prev,
                address_line1: `${latitude.toFixed(6)}, ${longitude.toFixed(
                  6
                )}`,
              }
              : prev
          );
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
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 10000,
      }
    );
  };

  /* ============ STATUS COLOR ============ */

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800";
      case "processing":
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  /* ============ GLOBAL LOADING ============ */

  if (authLoading || !user || !userId || profileLoading) {
    return (
      <StoreLayout>
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </StoreLayout>
    );
  }

  /* ============ RENDER ============ */

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">My Account</h1>

        <Tabs defaultValue="profile">
          <TabsList className="grid grid-cols-3 max-w-md">
            <TabsTrigger value="profile">
              <User className="h-4 w-4 mr-1" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="addresses">
              <MapPin className="h-4 w-4 mr-1" />
              Addresses
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Package className="h-4 w-4 mr-1" />
              Orders
            </TabsTrigger>
          </TabsList>

          {/* PROFILE TAB */}
          <TabsContent value="profile">
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent>
                {profileError && (
                  <p className="text-sm text-red-500 mb-2">
                    {(profileErr as Error).message}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateProfileMutation.mutate();
                  }}
                  className="space-y-4 max-w-md"
                >
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      value={profile?.email ?? (user as any).email}
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input
                      value={profileForm.full_name}
                      onChange={(e) =>
                        setProfileForm((prev) => ({
                          ...prev,
                          full_name: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                    >
                      {updateProfileMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Saving
                        </>
                      ) : (
                        "Save"
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="destructive"
                      onClick={signOut}
                    >
                      Sign Out
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ADDRESSES TAB */}
          <TabsContent value="addresses">
            <Card className="mt-4">
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Addresses</CardTitle>
                <Button
                  size="sm"
                  onClick={() => {
                    // start adding a new address
                    const empty: Address = {
                      id: 0,
                      label: "",
                      address_line1: "",
                      address_line2: "",
                      city: "",
                      state: "",
                      postal_code: "",
                      is_default: false,
                    };
                    setEditingAddress(empty);
                    setEditForm(empty);
                    setIsNewAddress(true);
                    setGeoLocation(null);
                  }}
                >
                  + Add Address
                </Button>
              </CardHeader>
              <CardContent>
                {addressesLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : addressesError ? (
                  <p className="text-sm text-red-500">
                    {(addressesErr as Error).message}
                  </p>
                ) : addresses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No addresses found. Click &quot;Add Address&quot; to create
                    one.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {addresses.map((a) => (
                      <div
                        key={a.id}
                        className="border rounded-lg p-4 flex items-start justify-between gap-4"
                      >
                        <div>
                          <p className="font-medium">
                            {a.label || "Address"}{" "}
                            {a.is_default && (
                              <Badge className="ml-2 bg-emerald-100 text-emerald-700">
                                Default
                              </Badge>
                            )}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {a.address_line1}
                            {a.address_line2 && `, ${a.address_line2}`}
                            {", "}
                            {a.city}
                            {a.state && `, ${a.state}`}
                            {a.postal_code && ` - ${a.postal_code}`}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          {!a.is_default && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={setDefaultAddressMutation.isPending}
                              onClick={() =>
                                setDefaultAddressMutation.mutate(a)
                              }
                            >
                              Set Default
                            </Button>
                          )}
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingAddress(a);
                                setIsNewAddress(false);
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-red-300 text-red-600 hover:bg-red-50"
                              disabled={deleteAddressMutation.isPending}
                              onClick={() => handleRemoveAddress(a.id)}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ORDERS TAB */}
          <TabsContent value="orders">
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Orders</CardTitle>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : ordersError ? (
                  <p className="text-sm text-red-500">
                    {(ordersErr as Error).message}
                  </p>
                ) : orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No orders yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {orders.map((o) => (
                      <div
                        key={o.id}
                        className="border rounded-lg p-4 space-y-1"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-semibold">
                            #{o.order_number}
                          </span>
                          <Badge className={getStatusColor(o.status)}>
                            {o.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {o.created_at
                            ? format(new Date(o.created_at), "dd MMM yyyy")
                            : ""}
                          {o.items_count !== undefined &&
                            ` · ${o.items_count} item${o.items_count === 1 ? "" : "s"
                            }`}
                        </p>
                        <p className="font-semibold">₹{o.total}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* EDIT / ADD ADDRESS DIALOG */}
      <Dialog
        open={!!editingAddress}
        onOpenChange={(open) => {
          if (!open) setEditingAddress(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isNewAddress ? "Add Address" : "Edit Address"}
            </DialogTitle>
          </DialogHeader>

          {editForm && (
            <div className="space-y-3 mt-2">
              <div className="space-y-1">
                <Label>Label</Label>
                <Input
                  value={editForm.label ?? ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev!,
                      label: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label>Address Line 1</Label>
                <div className="flex gap-2">
                  <Input
                    className="flex-1"
                    value={editForm.address_line1 ?? ""}
                    onChange={(e) =>
                      setEditForm((prev) => ({
                        ...prev!,
                        address_line1: e.target.value,
                      }))
                    }
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleUseCurrentLocationForAddress}
                  >
                    Use my location
                  </Button>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Address Line 2</Label>
                <Input
                  value={editForm.address_line2 ?? ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev!,
                      address_line2: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label>City</Label>
                <Input
                  value={editForm.city ?? ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev!,
                      city: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label>State</Label>
                <Input
                  value={editForm.state ?? ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev!,
                      state: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-1">
                <Label>Postal Code</Label>
                <Input
                  value={editForm.postal_code ?? ""}
                  onChange={(e) =>
                    setEditForm((prev) => ({
                      ...prev!,
                      postal_code: e.target.value,
                    }))
                  }
                />
              </div>

              {geoLocation && (
                <div className="mt-2">
                  <Label className="text-xs text-muted-foreground">
                    Location preview
                  </Label>
                  <div className="mt-1">
                    <iframe
                      title="Address location map"
                      width="100%"
                      height="180"
                      style={{ border: 0 }}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      src={`https://www.google.com/maps?q=${geoLocation.lat},${geoLocation.lng}&z=16&output=embed`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="mt-4 space-x-2">
            <Button variant="outline" onClick={() => setEditingAddress(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleSaveAddress(true)}
              disabled={updateAddressMutation.isPending}
            >
              {updateAddressMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save & Set Default"
              )}
            </Button>
            <Button
              onClick={() => handleSaveAddress(false)}
              disabled={updateAddressMutation.isPending}
            >
              {updateAddressMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StoreLayout>
  );
}