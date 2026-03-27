import { ReactNode } from "react";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useLocation, Link } from "react-router-dom";

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
}

const pathNames: Record<string, string> = {
  admin: "Dashboard",
  products: "Products",
  categories: "Categories",
  banners: "Banners",
  orders: "Orders",
  customers: "Customers",
  drivers: "Drivers",
  tracking: "Live Tracking",
};

export function AdminLayout({ children, title, description }: AdminLayoutProps) {
  const location = useLocation();
  const pathSegments = location.pathname.split("/").filter(Boolean);

  return (
    <SidebarProvider>
      <AdminSidebar />

      {/* RIGHT PANEL: apply gradient background for ALL admin pages */}
      <SidebarInset
        className="
          flex min-h-screen flex-col
          bg-[linear-gradient(135deg,#ffe4f1,#d9fbe6,#ffd6a5,#c7d2fe,#fef9c3)]
        "
      >
        {/* Header: slightly white so breadcrumb/title are readable, but gradient still soft behind */}
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-white/60 bg-white/80 backdrop-blur-sm px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 h-4 border-white/60"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/admin">Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              {pathSegments.slice(1).map((segment, index) => (
                <div key={segment} className="flex items-center gap-2">
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {index === pathSegments.length - 2 ? (
                      <BreadcrumbPage>
                        {pathNames[segment] || segment}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link
                          to={`/${pathSegments
                            .slice(0, index + 2)
                            .join("/")}`}
                        >
                          {pathNames[segment] || segment}
                        </Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </div>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        {/* Main content: no extra background, so all pages share the same gradient */}
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {description && (
              <p className="mt-1 text-muted-foreground">{description}</p>
            )}
          </div>

          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}