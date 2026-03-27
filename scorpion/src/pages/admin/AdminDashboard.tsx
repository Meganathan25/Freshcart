import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatsCard } from "@/components/admin/StatsCard";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  ShoppingCart,
  Users,
  Truck,
  TrendingUp,
  Clock,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { API_BASE_URL } from "@/lib/api";
import { formatCurrency } from "@/lib/currency";

interface RecentOrder {
  id: string;
  order_number: string;
  status: string;
  total: number;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

interface AdminStats {
  products: number;
  orders: number;
  customers: number;
  activeDeliveries: number;
  todayRevenue: number;
  todayRevenueChange: number;
  avgDeliveryMinutes: number;
  avgDeliveryDiffMinutes: number;
}

export default function AdminDashboard() {
  // ---- load global stats ----
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErr,
  } = useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-stats.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load stats");
      return (await res.json()) as AdminStats;
    },
  });

  // ---- load recent orders ----
  const {
    data: recentOrders = [],
    isLoading: ordersLoading,
    isError: ordersError,
    error: ordersErr,
  } = useQuery<RecentOrder[]>({
    queryKey: ["recent-orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-recent-orders.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load recent orders");
      return (await res.json()) as RecentOrder[];
    },
  });

  // STATUS: text + border color only (no solid background), small pill
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "text-yellow-500 border-yellow-400/60",
      confirmed: "text-sky-500 border-sky-400/60",
      preparing: "text-purple-500 border-purple-400/60",
      out_for_delivery: "text-blue-500 border-blue-400/60",
      delivered: "text-emerald-500 border-emerald-400/60",
      cancelled: "text-red-500 border-red-400/60",
      cancel: "text-red-500 border-red-400/60",
    };
    return colors[status] || "text-slate-600 border-slate-300";
  };

  // headers: bold, light green, uppercase
  const headerClassName = "font-semibold text-emerald-500 uppercase";

  const orderColumns: Column<RecentOrder>[] = [
    {
      header: <span className={headerClassName}>ORDER #</span>,
      accessorKey: "order_number",
      cell: (order) => (
        <span className="font-semibold uppercase">{order.order_number}</span>
      ),
    },
    {
      header: <span className={headerClassName}>CUSTOMER</span>,
      cell: (order) => (
        <span className="font-semibold text-slate-900">
          {order.profiles?.full_name ?? order.profiles?.email ?? "N/A"}
        </span>
      ),
    },
    {
      header: <span className={headerClassName}>STATUS</span>,
      cell: (order) => (
        <Badge
          variant="outline"
          className={`bg-transparent rounded-full px-4 py-[2px] text-[11px] tracking-wide ${getStatusColor(
            order.status
          )} font-semibold uppercase`}
        >
          {order.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      header: <span className={headerClassName}>TOTAL</span>,
      cell: (order) => (
        <span className="font-semibold uppercase">
          {formatCurrency(order.total)}
        </span>
      ),
    },
    {
      header: <span className={headerClassName}>DATE</span>,
      cell: (order) => (
        <span className="font-semibold uppercase">
          {format(new Date(order.created_at), "MMM d, h:mm a")}
        </span>
      ),
    },
  ];

  const todayRevenue = stats?.todayRevenue ?? 0;
  const todayRevenueChange = stats?.todayRevenueChange ?? 0;
  const isPositiveChange = todayRevenueChange >= 0;

  const avgDeliveryMinutes = stats?.avgDeliveryMinutes ?? 0;
  const avgDeliveryDiffMinutes = stats?.avgDeliveryDiffMinutes ?? 0;

  const gradientClass =
    "border-none shadow-md text-slate-900 bg-[linear-gradient(135deg,#ffe4f1,#d9fbe6,#ffd6a5,#c7d2fe,#fef9c3)]";

  return (
    <AdminLayout
      title="Dashboard"
      description="Here Overview Of The FRESHCART APP Usages"
    >
      <div className="min-h-screen bg-slate-100">
        <div className="space-y-6 animate-fade-in p-4 md:p-6">
          {/* Top stats cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatsCard
              title="Total Products"
              value={stats?.products ?? 0}
              icon={<Package className="h-6 w-6 text-emerald-600" />}
              trend={{ value: 12, isPositive: true }}
              loading={statsLoading}
              error={statsError ? (statsErr as Error).message : undefined}
            />
            <StatsCard
              title="Total Orders"
              value={stats?.orders ?? 0}
              icon={<ShoppingCart className="h-6 w-6 text-emerald-600" />}
              trend={{ value: 8, isPositive: true }}
              loading={statsLoading}
              error={statsError ? (statsErr as Error).message : undefined}
            />
            <StatsCard
              title="Total Customers"
              value={stats?.customers ?? 0}
              icon={<Users className="h-6 w-6 text-emerald-600" />}
              trend={{ value: 5, isPositive: true }}
              loading={statsLoading}
              error={statsError ? (statsErr as Error).message : undefined}
            />
            <StatsCard
              title="Active Deliveries"
              value={stats?.activeDeliveries ?? 0}
              icon={<Truck className="h-6 w-6 text-emerald-600" />}
              loading={statsLoading}
              error={statsError ? (statsErr as Error).message : undefined}
            />
          </div>

          {/* Revenue + Avg delivery time */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Today's Revenue */}
            <Card className={gradientClass}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Today&apos;s Revenue
                </CardTitle>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? "Loading..." : formatCurrency(todayRevenue)}
                </div>
                {!statsLoading && !statsError && (
                  <p className="mt-1 text-xs text-emerald-700">
                    {isPositiveChange ? "↑" : "↓"}{" "}
                    {todayRevenueChange.toFixed(1)}% from yesterday
                  </p>
                )}
                {statsError && (
                  <p className="mt-1 text-xs text-red-700">
                    Failed to load: {(statsErr as Error).message}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Avg Delivery Time */}
            <Card className={gradientClass}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Avg. Delivery Time
                </CardTitle>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">
                  <Clock className="h-4 w-4 text-emerald-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading
                    ? "Loading..."
                    : `${avgDeliveryMinutes.toFixed(0)} min`}
                </div>
                {!statsLoading && !statsError && (
                  <p className="mt-1 text-xs text-emerald-700">
                    {avgDeliveryDiffMinutes === 0
                      ? "No change from last week"
                      : `${avgDeliveryDiffMinutes > 0 ? "↑ " : "↓ "}${avgDeliveryDiffMinutes.toFixed(
                        1
                      )} min from last week`}
                  </p>
                )}
                {statsError && (
                  <p className="mt-1 text-xs text-red-700">
                    Failed to load: {(statsErr as Error).message}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders */}
          <div className={`${gradientClass} rounded-xl p-4 md:p-6 shadow-md`}>
            <DataTable
              title="RECENT ORDERS"
              columns={orderColumns}
              data={recentOrders}
              isLoading={ordersLoading}
              emptyMessage={
                ordersError
                  ? `Failed to load orders: ${(ordersErr as Error).message}`
                  : "No orders yet"
              }
            />
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}