// src/main.tsx
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";

import App from "./App";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

const queryClient = new QueryClient();

// If your app URL is http://localhost:8080/Freshcart/
// then Vite BASE_URL should be "/Freshcart/"
// This makes router paths work correctly.
const basename = import.meta.env.BASE_URL || "/";

createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <BrowserRouter basename={basename}>
                <AuthProvider>
                    <CartProvider>
                        <TooltipProvider>
                            <Toaster />
                            <Sonner />
                            <App />
                        </TooltipProvider>
                    </CartProvider>
                </AuthProvider>
            </BrowserRouter>
        </QueryClientProvider>
    </React.StrictMode>
);