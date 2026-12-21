"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { getPendingStockNotificationCount } from "@/app/actions/admin-stock-notifications";

const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/products": "Productos",
  "/admin/orders": "Pedidos",
  "/admin/customers": "Clientes",
  "/admin/reviews": "Reseñas",
  "/admin/notifications": "Notificaciones",
  "/admin/newsletters": "Newsletter",
  "/admin/settings": "Configuración",
};

const POLL_INTERVAL_MS = 60_000;

function usePendingNotifications(pathname: string): number {
  const [count, setCount] = React.useState(0);

  // Refresh on navigation (so it updates after handling requests) and every minute.
  React.useEffect(() => {
    let cancelled = false;
    const load = () =>
      getPendingStockNotificationCount()
        .then((n) => !cancelled && setCount(n))
        .catch(() => {});
    load();
    const id = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [pathname]);

  return count;
}

export function AdminHeader() {
  const pathname = usePathname();
  const title = pageTitles[pathname] || "Admin";
  const pending = usePendingNotifications(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm lg:px-6">
      <div className="pl-12 lg:pl-0">
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/admin/notifications"
          aria-label={
            pending > 0
              ? `Notificaciones: ${pending} pendiente${pending > 1 ? "s" : ""}`
              : "Notificaciones"
          }
          title="Solicitudes de stock pendientes"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Bell className="h-4 w-4" />
          {pending > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background">
              {pending > 99 ? "99+" : pending}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
