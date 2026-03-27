import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Truck, RefreshCw, User, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";

// Fix default Leaflet marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom driver icon with driver id text inside the circle
const createDriverIcon = (isOnline: boolean, label: string) =>
  L.divIcon({
    className: "custom-driver-marker",
    html: `<div style="
      background: ${isOnline ? "hsl(142, 70%, 45%)" : "hsl(220, 10%, 45%)"};
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: white;
    ">
      ${label}
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

interface LiveDriver {
  driver_id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  is_online: boolean;
  updated_at: string | null;
}

interface DriverLocationsResponse {
  success: boolean;
  data: LiveDriver[];
  message?: string;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

// same gradient as your dashboard stats boxes
const gradientCardClass =
  "border-none shadow-md text-slate-900 bg-[linear-gradient(135deg,#ffe4f1,#d9fbe6,#ffd6a5,#c7d2fe,#fef9c3)]";

export default function AdminTracking() {
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    20.5937, 78.9629, // default center (India)
  ]);

  const {
    data: drivers = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching, // shows when a fetch is in progress
  } = useQuery<LiveDriver[]>({
    queryKey: ["live-drivers"],
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/tracking/get_driver_locations.php`
      );
      const json = (await res.json()) as DriverLocationsResponse;
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load driver locations");
      }
      return json.data || [];
    },
    refetchInterval: 0, // no auto refresh, manual only
    refetchOnWindowFocus: false,
  });

  // Drivers that have coordinates
  const driversWithCoords = drivers.filter(
    (d) => d.latitude !== null && d.longitude !== null
  );

  const onlineDrivers = drivers.filter((d) => d.is_online);

  // Update map center when data changes
  useEffect(() => {
    if (selectedDriverId) {
      const d = driversWithCoords.find(
        (d) => d.driver_id === selectedDriverId
      );
      if (d && d.latitude !== null && d.longitude !== null) {
        setMapCenter([d.latitude, d.longitude]);
      }
    } else if (driversWithCoords.length > 0) {
      const first = driversWithCoords[0];
      setMapCenter([first.latitude!, first.longitude!]);
    }
  }, [driversWithCoords, selectedDriverId]);

  const selectedDriver =
    selectedDriverId !== null
      ? drivers.find((d) => d.driver_id === selectedDriverId) || null
      : null;

  return (
    <AdminLayout
      title="Live Tracking"
      description="Real-time driver location tracking"
    >
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Live Map */}
        <div className="lg:col-span-3">
          {/* Live Map card with light green background */}
          <Card className="overflow-hidden bg-green-50 border border-green-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">Live Map</CardTitle>
              {/* Refresh button with gradient + spinner when fetching */}
              <Button
                size="sm"
                onClick={() => {
                  void refetch();
                }}
                disabled={isFetching}
                className={cn(
                  "border-none text-slate-900 hover:opacity-90",
                  "bg-[linear-gradient(135deg,#ffe4f1,#d9fbe6,#ffd6a5,#c7d2fe,#fef9c3)]"
                )}
              >
                {isFetching ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Refresh
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[500px] w-full rounded-b-md overflow-hidden">
                <MapContainer
                  center={mapCenter}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapUpdater center={mapCenter} />

                  {driversWithCoords.map((d, idx) => {
                    const offset = 0.00015; // ~15–20 meters
                    const lat = d.latitude! + idx * offset;
                    const lng = d.longitude! + idx * offset;

                    return (
                      <Marker
                        key={d.driver_id}
                        position={[lat, lng]}
                        icon={createDriverIcon(
                          d.is_online,
                          d.driver_id.toString()
                        )}
                        eventHandlers={{
                          click: () => setSelectedDriverId(d.driver_id),
                        }}
                      >
                        <Popup>
                          <div className="min-w-[180px]">
                            <p className="font-medium">
                              {d.full_name || "Unknown Driver"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {d.phone}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Last update:{" "}
                              {d.updated_at
                                ? new Date(
                                  d.updated_at
                                ).toLocaleTimeString()
                                : "N/A"}
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
              {isLoading && (
                <p className="p-4 text-sm text-muted-foreground">
                  Loading drivers…
                </p>
              )}
              {isError && (
                <p className="p-4 text-sm text-red-500">
                  Error: {(error as Error).message}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Drivers Online card with gradient */}
          <Card className={gradientCardClass}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70">
                  <Truck className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {onlineDrivers.length}
                  </p>
                  <p className="text-sm text-slate-800">
                    Drivers Online
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Drivers card with same gradient */}
          <Card className={gradientCardClass}>
            <CardHeader>
              <CardTitle className="text-lg">Active Drivers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {onlineDrivers.length === 0 ? (
                <div className="text-center py-4">
                  <MapPin className="mx-auto h-8 w-8 text-slate-700/60" />
                  <p className="text-sm text-slate-800 mt-2">
                    No drivers online
                  </p>
                </div>
              ) : (
                onlineDrivers.map((d) => (
                  <button
                    key={d.driver_id}
                    className={cn(
                      "w-full text-left p-3 rounded-lg border flex items-center gap-3 transition-colors",
                      selectedDriverId === d.driver_id
                        ? "bg-white/40 border-white/60"
                        : "bg-white/20 hover:bg-white/40 border-white/50"
                    )}
                    onClick={() => setSelectedDriverId(d.driver_id)}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70">
                      <User className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm text-slate-900">
                        {d.full_name || "Unknown"}
                      </p>
                      <p className="text-xs text-slate-800/80">
                        {d.phone || "-"}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-emerald-600 text-white border-emerald-700 text-xs"
                    >
                      Online
                    </Badge>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          {/* Selected driver details with gradient (optional) */}
          {selectedDriver && (
            <Card className={gradientCardClass}>
              <CardHeader>
                <CardTitle className="text-lg">Driver Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-900">
                <div>
                  <p className="text-slate-700">Driver ID</p>
                  <p className="font-medium">
                    {selectedDriver.driver_id}
                  </p>
                </div>
                <div>
                  <p className="text-slate-700">Name</p>
                  <p className="font-medium">
                    {selectedDriver.full_name || "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-700">Phone</p>
                  <p className="font-medium">
                    {selectedDriver.phone || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-700">Last Updated</p>
                  <p className="font-medium">
                    {selectedDriver.updated_at
                      ? new Date(
                        selectedDriver.updated_at
                      ).toLocaleString()
                      : "N/A"}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}