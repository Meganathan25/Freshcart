import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, MapPin } from "lucide-react";

// Adjust these to match your actual columns
export type Address = {
    id: number;
    label: string;               // Home / Work / etc.
    line1: string;
    line2: string;
    city: string;
    pincode: string;
    is_default: boolean;
    latitude: number | null;
    longitude: number | null;
};

type AddressFormState = {
    id?: number;
    label: string;
    line1: string;
    line2: string;
    city: string;
    pincode: string;
    notes: string;
};

async function reverseGeocode(lat: number, lng: number) {
    const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
            headers: {
                "User-Agent": "quickcart-app", // required by Nominatim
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
        `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

    const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.suburb ||
        addr.state_district ||
        addr.state ||
        "";

    const pincode = addr.postcode || "";

    const line2 = [
        city,
        addr.state,
        addr.postcode,
        addr.country,
    ]
        .filter(Boolean)
        .join(", ");

    return { line1, line2, city, pincode };
}

export function AddressesTab() {
    const { user } = useAuth();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [isSaving, setIsSaving] = useState(false);
    const [editing, setEditing] = useState<AddressFormState | null>(null);
    const [geoLocation, setGeoLocation] = useState<{ lat: number; lng: number } | null>(
        null
    );

    // ---------- LOAD ADDRESSES ----------
    const {
        data: addresses = [],
        isLoading,
        isError,
        error,
    } = useQuery<Address[]>({
        queryKey: ["addresses", user?.id],
        enabled: !!user,
        queryFn: async () => {
            const res = await fetch(
                `${API_BASE_URL}/addresses/get-addresses.php?user_id=${user!.id}`,
                { headers: { Accept: "application/json" } }
            );
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Failed to load addresses");
            }
            // adjust key if backend returns `json.addresses` instead of `json.data`
            return (json.addresses || json.data || []) as Address[];
        },
    });

    // ---------- HANDLERS ----------
    const startAdd = () => {
        setGeoLocation(null);
        setEditing({
            label: "Home",
            line1: "",
            line2: "",
            city: "",
            pincode: "",
            notes: "",
        });
    };

    const startEdit = (addr: Address) => {
        setGeoLocation(
            addr.latitude && addr.longitude
                ? { lat: addr.latitude, lng: addr.longitude }
                : null
        );
        setEditing({
            id: addr.id,
            label: addr.label,
            line1: addr.line1,
            line2: addr.line2,
            city: addr.city,
            pincode: addr.pincode,
            notes: "",
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        setGeoLocation(null);
    };

    const handleUseLocation = () => {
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
                    const { line1, line2, city, pincode } = await reverseGeocode(
                        latitude,
                        longitude
                    );
                    setEditing((prev) =>
                        prev
                            ? {
                                ...prev,
                                line1,
                                line2: line2 || prev.line2,
                                city: city || prev.city,
                                pincode: pincode || prev.pincode,
                            }
                            : prev
                    );

                    toast({
                        title: "Location detected",
                        description: "Address fields filled from your current location.",
                    });
                } catch (err) {
                    console.error("Reverse geocode failed", err);
                    setEditing((prev) =>
                        prev
                            ? {
                                ...prev,
                                line1: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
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

    const saveAddress = async (makeDefault: boolean = false) => {
        if (!user || !editing) return;
        setIsSaving(true);

        try {
            const res = await fetch(`${API_BASE_URL}/addresses/update.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: editing.id ?? null,
                    user_id: user.id,
                    label: editing.label,
                    line1: editing.line1,
                    line2: editing.line2,
                    city: editing.city,
                    pincode: editing.pincode,
                    notes: editing.notes,
                    latitude: geoLocation?.lat ?? null,
                    longitude: geoLocation?.lng ?? null,
                    is_default: makeDefault ? 1 : undefined, // backend should treat 1 as true
                }),
            });

            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Failed to save address");
            }

            toast({
                title: editing.id ? "Address updated" : "Address added",
            });

            setEditing(null);
            setGeoLocation(null);
            await queryClient.invalidateQueries({ queryKey: ["addresses", user.id] });
        } catch (err: any) {
            toast({
                title: "Failed to save address",
                description: err.message || "Unknown error",
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    const deleteAddress = async (id: number) => {
        if (!user) return;
        if (!confirm("Remove this address?")) return;

        try {
            const res = await fetch(
                `${API_BASE_URL}/addresses/delete-address.php`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id, user_id: user.id }),
                }
            );
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Failed to delete address");
            }

            toast({ title: "Address removed" });
            await queryClient.invalidateQueries({ queryKey: ["addresses", user.id] });
        } catch (err: any) {
            toast({
                title: "Failed to remove address",
                description: err.message || "Unknown error",
                variant: "destructive",
            });
        }
    };

    const setDefault = async (id: number) => {
        if (!user) return;
        try {
            const res = await fetch(`${API_BASE_URL}/addresses/update.php`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id,
                    user_id: user.id,
                    is_default: 1,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Failed to set default address");
            }
            toast({ title: "Default address updated" });
            await queryClient.invalidateQueries({ queryKey: ["addresses", user.id] });
        } catch (err: any) {
            toast({
                title: "Failed to set default",
                description: err.message || "Unknown error",
                variant: "destructive",
            });
        }
    };

    // ---------- RENDER ----------
    if (!user) {
        return <p className="text-sm text-muted-foreground">Please sign in to manage addresses.</p>;
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Addresses</h2>
                <Button size="sm" onClick={startAdd}>
                    + Add Address
                </Button>
            </div>

            {/* Add/Edit form */}
            {editing && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="h-5 w-5" />
                            {editing.id ? "Edit Address" : "New Address"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="label">Label</Label>
                                <Input
                                    id="label"
                                    value={editing.label}
                                    onChange={(e) =>
                                        setEditing((prev) =>
                                            prev ? { ...prev, label: e.target.value } : prev
                                        )
                                    }
                                    placeholder="Home, Work, etc."
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="pincode">Pincode</Label>
                                <Input
                                    id="pincode"
                                    value={editing.pincode}
                                    onChange={(e) =>
                                        setEditing((prev) =>
                                            prev ? { ...prev, pincode: e.target.value } : prev
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="line1">Address Line 1</Label>
                            <div className="flex gap-2">
                                <Input
                                    id="line1"
                                    className="flex-1"
                                    value={editing.line1}
                                    onChange={(e) =>
                                        setEditing((prev) =>
                                            prev ? { ...prev, line1: e.target.value } : prev
                                        )
                                    }
                                    required
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleUseLocation}
                                >
                                    Use my location
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="line2">Address Line 2</Label>
                            <Input
                                id="line2"
                                value={editing.line2}
                                onChange={(e) =>
                                    setEditing((prev) =>
                                        prev ? { ...prev, line2: e.target.value } : prev
                                    )
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="city">City</Label>
                            <Input
                                id="city"
                                value={editing.city}
                                onChange={(e) =>
                                    setEditing((prev) =>
                                        prev ? { ...prev, city: e.target.value } : prev
                                    )
                                }
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notes</Label>
                            <Textarea
                                id="notes"
                                value={editing.notes}
                                onChange={(e) =>
                                    setEditing((prev) =>
                                        prev ? { ...prev, notes: e.target.value } : prev
                                    )
                                }
                                placeholder="Landmark, floor, etc."
                                rows={2}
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
                                        height="220"
                                        style={{ border: 0 }}
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        src={`https://www.google.com/maps?q=${geoLocation.lat},${geoLocation.lng}&z=16&output=embed`}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={cancelEdit}
                                disabled={isSaving}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => saveAddress(true)}
                                disabled={isSaving}
                            >
                                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save &amp; Set Default
                            </Button>
                            <Button
                                type="button"
                                onClick={() => saveAddress(false)}
                                disabled={isSaving}
                            >
                                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Existing addresses */}
            <Card>
                <CardHeader>
                    <CardTitle>Saved Addresses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
                    {isError && (
                        <p className="text-sm text-red-500">
                            Failed to load addresses: {(error as Error).message}
                        </p>
                    )}

                    {!isLoading && !isError && addresses.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            You have no saved addresses yet. Click &quot;Add Address&quot; to create
                            one.
                        </p>
                    )}

                    {addresses.map((addr) => (
                        <div
                            key={addr.id}
                            className="flex items-start justify-between rounded-lg border px-4 py-3"
                        >
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium">{addr.label}</span>
                                    {addr.is_default && (
                                        <Badge variant="outline" className="bg-emerald-100 text-emerald-700">
                                            Default
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {addr.line1}
                                    {addr.line2 && `, ${addr.line2}`}
                                    {addr.city && `, ${addr.city}`}
                                    {addr.pincode && ` - ${addr.pincode}`}
                                </p>
                            </div>

                            <div className="flex flex-col gap-1 items-end">
                                {!addr.is_default && (
                                    <Button
                                        size="xs"
                                        variant="secondary"
                                        onClick={() => setDefault(addr.id)}
                                    >
                                        Set Default
                                    </Button>
                                )}
                                <div className="flex gap-2">
                                    <Button size="sm" variant="outline" onClick={() => startEdit(addr)}>
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="border-red-500 text-red-600 hover:bg-red-50"
                                        onClick={() => deleteAddress(addr.id)}
                                    >
                                        Remove
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}