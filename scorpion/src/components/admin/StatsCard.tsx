import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  loading?: boolean;
  error?: string;
  className?: string;
}

export function StatsCard({
  title,
  value,
  icon,
  trend,
  loading,
  error,
  className,
}: StatsCardProps) {
  return (
    <Card
      className={cn(
        // gradient: light pink + light green + medium orange + soft blue + yellow
        "overflow-hidden border-none shadow-md text-slate-900 bg-[linear-gradient(135deg,#ffe4f1,#d9fbe6,#ffd6a5,#c7d2fe,#fef9c3)]",
        className
      )}
    >
      <CardContent className="p-4 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-700/80">{title}</p>

            {loading ? (
              <p className="mt-1 text-sm text-slate-800">Loading...</p>
            ) : error ? (
              <p className="mt-1 text-xs text-red-700">{error}</p>
            ) : (
              <>
                <p className="mt-1 text-3xl font-bold">{value}</p>
                {trend && (
                  <p
                    className={cn(
                      "mt-1 text-sm",
                      trend.isPositive ? "text-emerald-700" : "text-red-700"
                    )}
                  >
                    {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}% from
                    last week
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70 text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}