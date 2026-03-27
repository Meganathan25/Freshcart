import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

type Role = "customer" | "admin" | "driver";

interface ProtectedRouteProps {
  children: ReactNode;

  /** legacy flags (keep working) */
  requireAdmin?: boolean;
  requireDriver?: boolean;

  /**
   * ✅ NEW: if provided, only these roles can access.
   * Example:
   *  allowedRoles={["customer"]}
   *  allowedRoles={["driver"]}
   *  allowedRoles={["admin"]}
   */
  allowedRoles?: Role[];
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
  requireDriver = false,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isLoading, isAdmin, isDriver } = useAuth();
  const location = useLocation();

  // While restoring user from localStorage
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> go to login page
  if (!user) {
    return (
      <Navigate
        to="/shop/auth"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  // Determine the correct "home" route per role
  const role = (user.role as Role) || "customer";
  const roleHome =
    role === "admin" ? "/admin" : role === "driver" ? "/driver" : "/shop";

  // Legacy flags support
  if (requireAdmin && !isAdmin) return <Navigate to={roleHome} replace />;
  if (requireDriver && !isDriver) return <Navigate to={roleHome} replace />;

  // ✅ New role gating
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={roleHome} replace />;
  }

  return <>{children}</>;
}