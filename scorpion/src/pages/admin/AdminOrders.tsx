// src/pages/admin/AdminOrders.tsx

import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, MapPin } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { cn } from "@/lib/utils";

type OrderStatus = "confirmed" | "out_for_delivery" | "delivered" | "cancelled";

interface OrderItem {
  id: string;
  product_name: string;
  product_price: number;
  quantity: number;
  total: number;
}

interface Order {
  id: string;
  order_number: string;
  status: OrderStatus | string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  delivery_address_text: string | null;
  notes: string | null;
  created_at: string;
  profiles: {
    full_name: string | null;
    email: string | null;
    phone: string | null;
  } | null;

  order_items: OrderItem[];

  // from backend
  items_count?: number;
  itemsCount?: number;
  items?: number;
  items_lines?: number;
}

const statusOptions: { value: OrderStatus; label: string }[] = [
  { value: "confirmed", label: "Confirmed" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const getStatusTriggerColor = (status: string) => {
  switch (status) {
    case "confirmed":
      return "bg-orange-500 text-white border-orange-600";
    case "out_for_delivery":
      return "bg-amber-700 text-white border-amber-800";
    case "delivered":
      return "bg-emerald-600 text-white border-emerald-700";
    case "cancelled":
      return "bg-red-600 text-white border-red-700";
    default:
      return "bg-slate-500 text-white border-slate-600";
  }
};

function getItemsCount(order: Order): number {
  const fromApi = order.items_count ?? order.itemsCount ?? order.items;
  const n = Number(fromApi);
  if (Number.isFinite(n) && n > 0) return n;

  if (Array.isArray(order.order_items)) {
    return order.order_items.reduce(
      (sum, it) => sum + Number(it.quantity ?? 1),
      0
    );
  }
  return 0;
}

export default function AdminOrders() {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // LOAD ORDERS (ADMIN session required)
  const {
    data: orders = [],
    isLoading,
    error,
  } = useQuery<Order[]>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-orders.php`, {
        headers: { Accept: "application/json" },
        credentials: "include", // ✅ REQUIRED for PHP session auth
        cache: "no-store",
      });

      const json: any = await res.json().catch(() => null);

      if (!res.ok || !json) {
        throw new Error(json?.message || json?.error || "Failed to load orders");
      }

      if (json?.success === false) {
        throw new Error(json?.message || json?.error || "Failed to load orders");
      }

      if (!Array.isArray(json)) {
        throw new Error(json?.message || json?.error || "Invalid orders response");
      }

      return json as Order[];
    },
  });

  // UPDATE STATUS (ADMIN session required)
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const res = await fetch(`${API_BASE_URL}/admin-orders.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // ✅ REQUIRED for PHP session auth
        body: JSON.stringify({ id, status }),
      });

      const json: any = await res.json().catch(() => null);

      if (!res.ok || !json) {
        throw new Error(json?.message || json?.error || "Failed to update order");
      }

      if (json?.success === false) {
        throw new Error(json?.message || json?.error || "Failed to update order");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast({ title: "Order status updated" });
    },
    onError: (err: any) => {
      toast({
        title: "Error updating order",
        description: err?.message || "Failed to update",
        variant: "destructive",
      });
    },
  });

  const columns: Column<Order>[] = [
    {
      header: "Order",
      cell: (order) => (
        <div>
          <p className="font-medium">{order.order_number}</p>
          <p className="text-sm text-muted-foreground">
            {format(new Date(order.created_at), "MMM d, h:mm a")}
          </p>
        </div>
      ),
    },
    {
      header: "Customer",
      cell: (order) => (
        <div>
          <p className="font-medium">{order.profiles?.full_name || "Unknown"}</p>
          <p className="text-sm text-muted-foreground">{order.profiles?.email}</p>
        </div>
      ),
    },
    {
      header: "Items",
      cell: (order) => {
        const itemsCount = getItemsCount(order);
        return (
          <Badge variant="outline">
            {itemsCount} {itemsCount === 1 ? "item" : "items"}
          </Badge>
        );
      },
    },
    {
      header: "Total",
      cell: (order) => (
        <span className="font-medium">${Number(order.total).toFixed(2)}</span>
      ),
    },
    {
      header: "Status",
      cell: (order) => {
        const currentStatus = String(order.status);
        return (
          <Select
            value={currentStatus}
            onValueChange={(value) =>
              updateStatusMutation.mutate({
                id: order.id,
                status: value as OrderStatus,
              })
            }
          >
            <SelectTrigger
              className={cn(
                "w-40 justify-between rounded-full border text-xs font-medium capitalize",
                getStatusTriggerColor(currentStatus)
              )}
            >
              <SelectValue>{currentStatus.replaceAll("_", " ")}</SelectValue>
            </SelectTrigger>

            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      },
    },
    {
      header: "Actions",
      cell: (order) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => setSelectedOrder(order)}>
            <Eye className="h-4 w-4" />
          </Button>
          {order.delivery_address_text && (
            <Button variant="ghost" size="icon">
              <MapPin className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Orders" description="Manage and track customer orders">
      {error && <p className="text-sm text-red-600">{(error as Error).message}</p>}

      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        emptyMessage="No orders yet"
      />

      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Order {selectedOrder?.order_number}</DialogTitle>
            <DialogDescription>
              {selectedOrder &&
                format(new Date(selectedOrder.created_at), "MMMM d, yyyy 'at' h:mm a")}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              {/* Add any extra details you want here */}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}