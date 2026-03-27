import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Truck, MapPin, Shield, ArrowRight } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10" />
        <div className="relative container mx-auto px-4 py-20">
          <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary shadow-lg mb-8 animate-fade-in">
              <ShoppingBag className="h-10 w-10 text-primary-foreground" />
            </div>

            <h1 className="text-5xl font-bold tracking-tight mb-6 animate-slide-up">
              QuickCart
              <span className="block text-primary">Delivery</span>
            </h1>

            <p className="text-xl text-muted-foreground mb-8 max-w-xl animate-slide-up">
              Fresh groceries delivered to your doorstep. Fast, reliable, and always fresh.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 animate-slide-up">
              {/* Admin */}
              <Button size="lg" asChild>
                <Link to="/admin/login">
                  Admin Dashboard
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>

              {/* Customer / Storefront */}
              <Button size="lg" variant="outline" asChild>
                <Link to="/shop">
                  Start Shopping
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="container mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold text-center mb-12">Why Choose QuickCart?</h2>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center p-6 rounded-2xl bg-card border">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mx-auto mb-4">
              <Truck className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Fast Delivery</h3>
            <p className="text-muted-foreground">
              Get your groceries delivered in under 30 minutes
            </p>
          </div>

          <div className="text-center p-6 rounded-2xl bg-card border">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-secondary/10 text-secondary mx-auto mb-4">
              <MapPin className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Live Tracking</h3>
            <p className="text-muted-foreground">
              Track your order in real-time from store to door
            </p>
          </div>

          <div className="text-center p-6 rounded-2xl bg-card border">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary mx-auto mb-4">
              <Shield className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Fresh &amp; Safe</h3>
            <p className="text-muted-foreground">
              Quality checked products with secure handling
            </p>
          </div>
        </div>
      </div>

      {/* Admin Access Section */}
      <div className="bg-muted/50 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold mb-4">Store Administrator?</h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Access the admin dashboard to manage products, orders, banners, and track deliveries in real-time.
          </p>
          <Button asChild>
            <Link to="/admin/login">
              Go to Admin Login
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2026 QuickCart Delivery. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;