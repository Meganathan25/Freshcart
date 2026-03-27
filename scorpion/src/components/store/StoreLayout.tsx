import { ReactNode } from "react";
import { StoreHeader } from "./StoreHeader";
import { ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";

interface StoreLayoutProps {
  children: ReactNode;
}

export function StoreLayout({ children }: StoreLayoutProps) {
  return (
    // main app background set to dark to blend with your home page
    <div className="min-h-screen flex flex-col bg-[#020617]">
      <StoreHeader />

      <main className="flex-1">{children}</main>

      {/* Footer – dark with geometric/golden pattern */}
      <footer className="mt-auto border-t border-amber-500/40 bg-[#020617] bg-[url('/features-strip.svg')] bg-top bg-repeat-x text-slate-100">
        {/* semi‑transparent dark overlay so text is readable */}
        <div className="bg-black/70">
          <div className="container mx-auto px-4 py-6 flex flex-col md:flex-row justify-between items-center gap-4">
            {/* Logo + name */}
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 shadow-sm">
                <ShoppingBag className="h-4 w-4 text-white" />
              </div>
              <span className="font-semibold text-amber-200">FreshCart  </span>
            </div>

            {/* Footer nav links */}
            <div className="flex gap-6 text-sm text-slate-300">
              <Link
                to="/"
                className="hover:text-amber-300 transition-colors"
              >
                Home
              </Link>
              <Link
                to="/shop/products"
                className="hover:text-amber-300 transition-colors"
              >
                Products
              </Link>
              <Link
                to="/shop/categories"
                className="hover:text-amber-300 transition-colors"
              >
                Categories
              </Link>
            </div>

            {/* Copy text */}
            <p className="text-sm text-slate-400">
              © {new Date().getFullYear()} QuickCart. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}