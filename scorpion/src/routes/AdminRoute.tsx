import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

export function AdminRoute({ children }: { children: ReactNode }) {
    const { user, isAdmin, isLoading } = useAuth();

    if (isLoading) return null;              // or a loader
    if (!user || !isAdmin) {
        return <Navigate to="/shop/auth" replace />;
    }

    return <>{children}</>;
}