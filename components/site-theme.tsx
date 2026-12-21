"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Snowfall } from "@/components/snowfall";
import { getSettingWithDefault } from "@/lib/api/settings";
import { SNOW_THEMES, getThemeColors, isCatalogTheme, type CatalogTheme } from "@/lib/themes";

// Site-wide seasonal theme. The catalog page paints its own wrapper from the same
// setting, but every other public page (product detail, home, ...) reads the global
// shadcn tokens, so we override those on <html> while a non-default theme is active.
const OVERRIDDEN_TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--border",
  "--ring",
  "--muted-foreground",
] as const;

export function SiteTheme() {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [theme, setTheme] = useState<CatalogTheme>("theme-novus");
  const isAdmin = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    let cancelled = false;
    getSettingWithDefault("appearance.theme", "theme-novus")
      .then((value) => {
        if (!cancelled && isCatalogTheme(value)) setTheme(value);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // The default blue theme only recolours product pages (brand accents on price, buttons
  // and spec tiles); seasonal themes restyle the whole public site.
  const isProductPage = pathname?.startsWith("/productos/") ?? false;
  const brandOnly = theme === "theme-novus";
  const active = !isAdmin && (!brandOnly || isProductPage);

  useEffect(() => {
    const root = document.documentElement;
    if (!active) return;
    const c = getThemeColors(theme, resolvedTheme === "dark");
    const vars: Record<(typeof OVERRIDDEN_TOKENS)[number], string> = {
      "--background": c.background,
      "--foreground": c.text,
      "--card": c.card,
      "--card-foreground": c.text,
      "--popover": c.card,
      "--popover-foreground": c.text,
      "--primary": c.primary,
      "--primary-foreground": "#ffffff",
      "--border": c.border,
      "--ring": c.primary,
      "--muted-foreground": c.textSecondary,
    };
    const brandKeys = new Set<string>(["--primary", "--primary-foreground", "--ring"]);
    for (const [k, v] of Object.entries(vars)) {
      if (brandOnly && !brandKeys.has(k)) continue;
      root.style.setProperty(k, v);
    }
    return () => {
      for (const k of OVERRIDDEN_TOKENS) root.style.removeProperty(k);
    };
  }, [active, brandOnly, theme, resolvedTheme]);

  if (isAdmin || !SNOW_THEMES.includes(theme)) return null;
  return <Snowfall />;
}
