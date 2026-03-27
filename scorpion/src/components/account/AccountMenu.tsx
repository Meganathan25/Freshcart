import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { User, Package, MapPin, Bell, LayoutDashboard, LogOut } from "lucide-react";

export function AccountMenu() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();

    const isAdmin =
        user?.role === "admin" ||
        (user as any)?.is_admin === 1 ||
        (user as any)?.is_admin === true;

    if (!user) {
        return (
            <Link
                to="/shop/auth"
                className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
                <User className="h-4 w-4" />
                Sign in / Register
            </Link>
        );
    }

    const handleSignOut = async () => {
        await signOut();
        navigate("/shop/auth", { replace: true }); // ✅ always go to login page
    };

    const itemClass = ({ isActive }: { isActive: boolean }) =>
        cn(
            "flex items-center gap-3 px-2 py-1.5 rounded-md text-sm",
            isActive
                ? "bg-emerald-50 text-emerald-700 font-medium"
                : "text-slate-700 hover:bg-slate-50"
        );

    return (
        <div className="w-64 rounded-xl border bg-white/90 shadow-lg backdrop-blur px-4 py-3 space-y-1">
            <div className="mb-2 text-xs font-semibold tracking-wide text-emerald-600">
                YOUR ACCOUNT
            </div>

            <NavLink to="/shop/profile" className={itemClass}>
                <User className="h-4 w-4" />
                <span>My Profile</span>
            </NavLink>

            <NavLink to="/shop/orders" className={itemClass}>
                <Package className="h-4 w-4" />
                <span>My Orders</span>
            </NavLink>

            <NavLink to="/shop/addresses" className={itemClass}>
                <MapPin className="h-4 w-4" />
                <span>Saved Addresses</span>
            </NavLink>

            <NavLink to="/shop/notifications" className={itemClass}>
                <Bell className="h-4 w-4" />
                <span>Notifications</span>
            </NavLink>

            {isAdmin && (
                <NavLink to="/admin" className={itemClass}>
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Admin Dashboard</span>
                </NavLink>
            )}

            <div className="my-2 border-t border-slate-100" />

            <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 px-2 py-1.5 rounded-md text-sm font-medium text-red-600 hover:bg-red-50"
            >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
            </button>
        </div>
    );
}