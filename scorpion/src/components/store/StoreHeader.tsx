// src/components/store/StoreHeader.tsx

import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  User,
  Menu,
  Shield,
  LogOut,
  Package,
  MapPin,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const navLinks = [
  { label: "Home", path: "/" },
  { label: "Shop", path: "/shop" },
  { label: "Products", path: "/shop/products" },
  { label: "Categories", path: "/shop/categories" },
];

export function StoreHeader() {
  const { totalItems } = useCart();
  const { user, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return (
      location.pathname === path || location.pathname.startsWith(path + "/")
    );
  };

  const handleSignOut = () => {
    signOut();
    navigate("/shop/auth");
  };

  // use base URL so it works with /Freshcart/
  const logoUrl = `${import.meta.env.BASE_URL}freshcart-logo-icon.svg`;

  return (
    <header
      className="
        sticky top-0 z-50
        bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600
        text-white
        shadow-md
      "
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/shop" className="flex items-center gap-2">
            <img
              src={logoUrl}
              alt="FreshCart"
              className="h-9 w-9 rounded-2xl shadow-sm"
            />
            <span className="font-bold text-xl hidden sm:inline">
              Fresh<span className="font-extrabold">Cart</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-medium transition-colors pb-1 ${isActive(link.path)
                  ? "text-white border-b-2 border-white"
                  : "text-white/80 hover:text-white"
                  }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Cart */}
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="relative text-white hover:bg-white/10"
            >
              <Link to="/shop/cart">
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs bg-white text-orange-600">
                    {totalItems}
                  </Badge>
                )}
              </Link>
            </Button>

            {/* User menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-9 w-9 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 shadow-sm text-white transition-colors"
                  >
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="mt-2 w-64 rounded-xl border border-emerald-100 bg-white/95 shadow-[0_18px_45px_rgba(15,23,42,0.35)] backdrop-blur-sm p-1.5"
                >
                  <DropdownMenuLabel className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-500">
                    Account
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />

                  {/* My Profile */}
                  <DropdownMenuItem asChild>
                    <Link
                      to="/shop/profile"
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-500 group-hover:bg-emerald-100">
                        <User className="h-4 w-4" />
                      </span>
                      <span>My Profile</span>
                      <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                        View
                      </span>
                    </Link>
                  </DropdownMenuItem>

                  {/* Admin Dashboard (only for admins) */}
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link
                        to="/admin"
                        className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 group-hover:bg-slate-100">
                          <Shield className="h-4 w-4" />
                        </span>
                        <span className="font-medium">Admin Dashboard</span>
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {/* My Orders */}
                  <DropdownMenuItem asChild>
                    <Link
                      to="/shop/orders"
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 group-hover:bg-slate-100">
                        <Package className="h-4 w-4" />
                      </span>
                      <span className="font-medium">My Orders</span>
                    </Link>
                  </DropdownMenuItem>

                  {/* Saved Addresses */}
                  <DropdownMenuItem asChild>
                    <Link
                      to="/shop/addresses"
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 group-hover:bg-slate-100">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <span className="font-medium">Saved Addresses</span>
                    </Link>
                  </DropdownMenuItem>

                  {/* Notifications */}
                  <DropdownMenuItem asChild>
                    <Link
                      to="/shop/notifications"
                      className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-600 group-hover:bg-slate-100">
                        <Bell className="h-4 w-4" />
                      </span>
                      <span className="font-medium">Notifications</span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="my-1" />

                  {/* Sign Out */}
                  <DropdownMenuItem
                    onClick={handleSignOut}
                    className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 focus:bg-red-50 cursor-pointer"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-500 group-hover:bg-red-100">
                      <LogOut className="h-4 w-4" />
                    </span>
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="hidden sm:flex bg-white text-orange-600 border-white hover:bg-white/90"
              >
                <Link to="/shop/auth">Sign In</Link>
              </Button>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <nav className="flex flex-col gap-4 mt-8">
                  {navLinks.map((link) => (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`text-lg font-medium ${isActive(link.path)
                        ? "text-orange-600"
                        : "text-foreground"
                        }`}
                    >
                      {link.label}
                    </Link>
                  ))}
                  {!user && (
                    <Link
                      to="/shop/auth"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-lg font-medium"
                    >
                      Sign In
                    </Link>
                  )}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}