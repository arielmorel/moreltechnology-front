"use client";

import { usePathname } from "next/navigation";

/**
 * Renders the public-site chrome (navbar, footer, ...) everywhere except the
 * admin area, which ships its own sidebar and header.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  return <>{children}</>;
}
