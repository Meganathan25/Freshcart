// src/pages/store/SavedAddresses.tsx

import { useEffect, useState } from "react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

interface Address {
    id: number;
    user_id: number;
    label: string;
    address_line1: string;
    address_line2?: string | null;
    city: string;
    state: string;
    postal_code: string;
    is_default: 0 | 1;
    created_at: string;
    updated_at: string;
}

const API_BASE_URL = "http://localhost/quickcart-api";

export default function SavedAddresses() {
    const { user } = useAuth();
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        window.scrollTo(0, 0);

        async function load() {
            if (!user?.id) {
                setError("Please sign in to see your addresses.");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError(null);

                const url = `${API_BASE_URL}/addresses/get-addresses.php?user_id=${user.id}`;
                console.log("Fetching addresses from:", url);

                const res = await fetch(url, { credentials: "include" });
                const json = await res.json();
                console.log("Addresses API response:", json);

                if (!json.success) {
                    throw new Error(json.message || "Failed to load addresses");
                }

                setAddresses(json.data || []);
            } catch (e: any) {
                setError(e.message || "Error loading addresses");
            } finally {
                setLoading(false);
            }
        }

        load();
    }, [user?.id]);

    const handleRemove = async (id: number) => {
        const ok = window.confirm("Are you sure you want to remove this address?");
        if (!ok) return;

        try {
            const res = await fetch(
                `${API_BASE_URL}/addresses/delete-address.php`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({ id }),
                }
            );
            const json = await res.json();
            if (!json.success) {
                throw new Error(json.message || "Failed to remove address");
            }

            // Remove from UI
            setAddresses((prev) => prev.filter((a) => a.id !== id));
        } catch (e: any) {
            alert(e.message || "Error removing address");
        }
    };

    return (
        <StoreLayout>
            {/* gradient / light background for the whole page */}
            <div
                className="min-h-[calc(100vh-4rem)]"
                style={{
                    background:
                        "radial-gradient(circle at top, #e0f7ff 0%, #f9fafb 45%, #e0f2fe 100%)",
                }}
            >
                <div className="container mx-auto px-4 py-8 max-w-3xl">
                    <h1 className="text-2xl font-semibold mb-2 text-slate-900">
                        Saved Addresses
                    </h1>
                    <p className="text-sm text-slate-600 mb-6">
                        Manage your delivery addresses for faster checkout.
                    </p>

                    <div className="rounded-xl border border-white/70 bg-white/95 p-6 shadow-sm">
                        {loading && (
                            <p className="text-sm text-slate-500">Loading...</p>
                        )}

                        {!loading && error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}

                        {!loading && !error && addresses.length === 0 && (
                            <p className="text-sm text-slate-500">
                                You don&apos;t have any saved addresses yet.
                            </p>
                        )}

                        {!loading && !error && addresses.length > 0 && (
                            <ul className="space-y-4">
                                {addresses.map((addr) => (
                                    <li
                                        key={addr.id}
                                        className="rounded-lg border border-slate-100 bg-white p-4 text-sm text-slate-700 flex items-start justify-between gap-4"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="font-semibold text-slate-900">
                                                    {addr.label}
                                                </span>
                                                {addr.is_default === 1 && (
                                                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                                        Default
                                                    </span>
                                                )}
                                            </div>
                                            <div>
                                                {addr.address_line1}
                                                {addr.address_line2 && `, ${addr.address_line2}`}
                                            </div>
                                            <div>
                                                {addr.city}, {addr.state} {addr.postal_code}
                                            </div>
                                        </div>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="border-red-300 text-red-600 hover:bg-red-50"
                                            onClick={() => handleRemove(addr.id)}
                                        >
                                            Remove
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </StoreLayout>
    );
}