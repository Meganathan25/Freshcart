// src/pages/admin/AdminCustomers.tsx

import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { API_BASE_URL } from "@/lib/api";

interface Customer {
  id: string;
  full_name: string;
  name: string; // alias for full_name
  email: string;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  orders_count: number;
  total_spent: number;
}

export default function AdminCustomers() {
  const {
    data: customers = [],
    isLoading,
    error,
  } = useQuery<Customer[]>({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-customers.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to load customers");
      }
      // admin-customers.php returns a plain array: [ {...}, {...} ]
      return (await res.json()) as Customer[];
    },
  });

  const columns: Column<Customer>[] = [
    {
      header: "Customer",
      cell: (customer) => (
        <div>
          <p className="font-medium">
            {customer.full_name || customer.email}
          </p>
          <p className="text-sm text-muted-foreground">{customer.email}</p>
        </div>
      ),
    },
    {
      header: "Phone",
      cell: (customer) =>
        customer.phone ? (
          <span className="text-sm">{customer.phone}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      header: "Orders",
      cell: (customer) => (
        <div className="text-sm">
          <Badge variant="outline">{customer.orders_count} orders</Badge>
          <p className="text-xs text-muted-foreground mt-1">
            ${customer.total_spent.toFixed(2)} total
          </p>
        </div>
      ),
    },
    {
      header: "Status",
      cell: (customer) => (
        <Badge variant={customer.is_active ? "default" : "secondary"}>
          {customer.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      header: "Joined",
      cell: (customer) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(customer.created_at), "MMM d, yyyy")}
        </span>
      ),
    },
  ];

  return (
    <AdminLayout
      title="Customers"
      description="View and manage customer information"
    >
      <div className="space-y-4">
        {error && (
          <p className="text-sm text-red-600">
            {(error as Error).message}
          </p>
        )}

        <DataTable
          columns={columns}
          data={customers}
          isLoading={isLoading}
          emptyMessage="No customers yet"
        />
      </div>
    </AdminLayout>
  );
}