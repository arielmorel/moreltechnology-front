"use client";

import * as React from "react";
import { Product, ProductVariant, ProductPrice } from "@/lib/data";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  ShieldCheck,
  Truck,
  ShoppingCart,
  MessageCircle,
  Monitor,
  Gamepad2,
  ChevronDown,
  FileText,
  ArrowRightLeft,
  MapPin,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import { cn, parseSpecsFromString } from "@/lib/utils";
import { ConditionGuide } from "@/components/condition-guide";
import { NotifyWhenAvailable } from "@/components/notify-when-available";
import { useCart } from "@/lib/store";
import { toast } from "sonner";
import { trackContact } from "@/lib/analytics/events";
import { branchCity, getBranch, productWhatsAppUrl } from "@/lib/branch-contact";
import { SHIPPING_RATES } from "@/lib/shipping";

interface ProductInfoCardProps {
  product: Product;
  warrantyLabel: string;
  onAddToCart: () => void;
  selectedVariant?: ProductVariant;
  onVariantChange?: (variant: ProductVariant | undefined) => void;
  /** Branch that holds the product; drives the WhatsApp number and "Disponible en". */
  branch?: string;
}

export function ProductInfoCard({
  product,
  warrantyLabel,
  onAddToCart,
  selectedVariant,
  onVariantChange,
  branch,
}: ProductInfoCardProps) {
  const city = branchCity(getBranch(branch));
  // Parse specs from name/description if individual fields are empty
  const parsedSpecs = React.useMemo(() => {
    const hasAllSpecs = product.processor && product.ram && product.ssd;
    if (hasAllSpecs) return null;
    
    // Try parsing from name first, then description
    const textToParse = product.name || product.description || "";
    return parseSpecsFromString(textToParse);
  }, [product.name, product.description, product.processor, product.ram, product.ssd]);

  const displayProcessor = product.processor || parsedSpecs?.processor;
  const displayRam = product.ram || parsedSpecs?.ram;
  const displaySsd = product.ssd || parsedSpecs?.ssd;
  const displayGpu = product.gpu || parsedSpecs?.gpu;
  const displayScreenSize = product.screenSize || parsedSpecs?.screenSize;

  const specSummary = [
    displayProcessor?.split("/")[0].trim(),
    displayRam,
    displaySsd,
    displayScreenSize,
  ]
    .filter((s): s is string => Boolean(s && s !== "N/A" && s !== "Consultar"))
    .join(" · ");

  const activeVariants = React.useMemo(() => {
    return product.variants?.filter(v => v.active) ?? [];
  }, [product.variants]);

  const { compareItems, addToCompare, removeFromCompare } = useCart();
  const isComparing = React.useMemo(
    () => compareItems.some(item => item.id === product.id),
    [compareItems, product.id]
  );

  const handleCompare = () => {
    if (isComparing) {
      removeFromCompare(product.id);
      toast.success("Eliminado de comparación");
    } else if (compareItems.length >= 3) {
      toast.error("Máximo 3 productos para comparar");
    } else {
      addToCompare(product);
      toast.success("Agregado a comparación", {
        description: product.name,
      });
    }
  };

  // Build the full list of options: primary (from product) + additional variants
  const variantOptions = React.useMemo(() => {
    const primaryLabel = (product.description || product.name || "").split("|").map(s => s.trim()).filter(Boolean).join(" | ");
    const options: { id: string; label: string; prices: ProductPrice[] }[] = [
      { id: "__primary__", label: primaryLabel, prices: product.prices },
    ];
    for (const v of activeVariants) {
      options.push({ id: v.id, label: v.name, prices: v.prices });
    }
    return options;
  }, [product.description, product.name, product.prices, activeVariants]);

  const hasVariants = variantOptions.length > 1;
  const isPrimarySelected = !selectedVariant;
  const displayPrices: ProductPrice[] = selectedVariant?.prices && selectedVariant.prices.length > 0
    ? selectedVariant.prices
    : product.prices;

  return (
    <div className="px-3 md:px-0 mt-3 md:mt-0">
      <div className="bg-card rounded-2xl p-4 md:p-6 shadow-sm space-y-6">
        {/* Title, Condition, Tags & Share */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center text-[10px] font-semibold bg-muted text-muted-foreground px-2.5 py-1 rounded-full uppercase tracking-wider border border-border/50">
                  {product.condition}
                </span>
                <span className="hidden sm:inline-flex">
                  <ConditionGuide />
                </span>
              </div>
              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {product.tags.map((tag) => (
                    <span key={tag} className="text-[9px] font-medium bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleCompare}
              className={cn(
                "p-2 border border-border rounded-lg transition-all duration-200 shrink-0 active:scale-90 hover:shadow-sm",
                isComparing
                  ? "bg-violet-600 text-white border-violet-600"
                  : "text-muted-foreground hover:bg-muted"
              )}
              aria-label={isComparing ? "Quitar de comparación" : "Agregar a comparación"}
              title={isComparing ? "Quitar de comparación" : "Agregar a comparación"}
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>
          <h1 className="font-sans text-xl md:text-2xl font-bold text-foreground tracking-tight leading-tight">
            {product.name}
          </h1>
          {specSummary && (
            <p className="text-sm text-muted-foreground leading-snug">{specSummary}</p>
          )}
          {(selectedVariant?.sku || product.sku) && (
            <p className="text-xs text-muted-foreground">
              SKU: <span className="font-mono font-medium text-foreground">{selectedVariant?.sku || product.sku}</span>
            </p>
          )}
        </div>

        {/* Variant Selector */}
        {hasVariants && (
          <div className="space-y-2">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Configuración</h3>
            <div className="flex flex-col gap-2">
              {variantOptions.map((option) => {
                const isSelected = option.id === "__primary__" ? isPrimarySelected : selectedVariant?.id === option.id;
                const dopPrice = option.prices?.find(p => p.currency === "DOP");
                const price = dopPrice
                  ? (dopPrice.offerPrice && dopPrice.offerPrice > 0 ? dopPrice.offerPrice : dopPrice.priceOut)
                  : option.prices?.[0]?.priceOut ?? 0;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      if (option.id === "__primary__") {
                        onVariantChange?.(undefined);
                      } else {
                        const variant = activeVariants.find(v => v.id === option.id);
                        if (variant) onVariantChange?.(variant);
                      }
                    }}
                    className={cn(
                      "flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3 px-3 py-2.5 rounded-xl text-left text-xs font-medium border transition-all duration-200 active:scale-[0.98]",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-md"
                        : "bg-card text-muted-foreground border-border hover:border-border hover:bg-muted"
                    )}
                  >
                    <span className="line-clamp-3 sm:truncate flex-1 leading-snug">{option.label}</span>
                    <span className={cn(
                      "whitespace-nowrap font-semibold shrink-0",
                      isSelected ? "text-white/80" : "text-muted-foreground"
                    )}>
                      RD$ {price.toLocaleString("es-DO")}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Price Block */}
        <div className="space-y-1">
          {(displayPrices || []).filter(p => p.priceOut > 0).map((p) => {
            const symbol = p.currency === "USD" ? "US$" : "RD$";
            const hasDiscount = p.offerPrice != null && p.offerPrice > 0;
            const displayPrice = hasDiscount ? p.offerPrice! : p.priceOut;
            const discountPercent = hasDiscount ? Math.round(((p.priceOut - p.offerPrice!) / p.priceOut) * 100) : 0;
            return (
              <div key={p.currency} className="flex items-center gap-3 flex-wrap">
                <span className={cn(
                  "font-extrabold whitespace-nowrap",
                  p.currency === "USD" ? "text-lg text-muted-foreground" : "text-3xl text-primary",
                )}>
                  {symbol} {displayPrice.toLocaleString("es-DO")}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-muted-foreground line-through font-normal">
                    {symbol} {p.priceOut.toLocaleString("es-DO")}
                  </span>
                )}
                {hasDiscount && p.currency !== "USD" && (
                  <span className="inline-flex items-center bg-rose-100 text-rose-600 text-[11px] font-bold px-2 py-0.5 rounded-full">
                    -{discountPercent}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Trust signals next to the price (warranty from the product, branch stock,
            real shipping rate, financing) */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs font-medium">
          <li className="flex items-center gap-2 text-emerald-700 dark:text-emerald-500">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {warrantyLabel === "Certificada"
              ? "Garantía certificada por escrito"
              : `Garantía de ${warrantyLabel} por escrito`}
          </li>
          {product.quantity > 0 && (
            <li className="flex items-center gap-2 text-foreground">
              <MapPin className="w-4 h-4 shrink-0 text-muted-foreground" />
              Disponible en {city}
              {product.quantity <= 3 && (
                <span className="text-amber-600">· {product.quantity === 1 ? "última unidad" : `últimas ${product.quantity}`}</span>
              )}
            </li>
          )}
          <li className="flex items-center gap-2 text-foreground">
            <Truck className="w-4 h-4 shrink-0 text-muted-foreground" />
            Envío a todo el país desde RD$ {SHIPPING_RATES.GRAN_SANTO_DOMINGO}
          </li>
          <li className="flex items-center gap-2 text-foreground">
            <CreditCard className="w-4 h-4 shrink-0 text-muted-foreground" />
            <Link href="/financiamiento" className="underline underline-offset-2 hover:text-primary">
              Financiamiento disponible
            </Link>
          </li>
        </ul>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Specs Grid */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Especificaciones</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {displayProcessor && (
              <div className="flex items-center gap-2.5 bg-primary/5 rounded-xl p-3 border border-primary/15">
                <div className="flex items-center justify-center w-8 h-8 bg-card rounded-lg shadow-sm text-primary">
                  <Cpu className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold leading-none mb-0.5">CPU</p>
                  <p className="text-xs font-semibold text-foreground break-words">{displayProcessor}</p>
                </div>
              </div>
            )}
            {displayRam && (
              <div className="flex items-center gap-2.5 bg-primary/5 rounded-xl p-3 border border-primary/15">
                <div className="flex items-center justify-center w-8 h-8 bg-card rounded-lg shadow-sm text-primary">
                  <MemoryStick className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold leading-none mb-0.5">RAM</p>
                  <p className="text-xs font-semibold text-foreground break-words">{displayRam}</p>
                </div>
              </div>
            )}
            {displaySsd && (
              <div className="flex items-center gap-2.5 bg-primary/5 rounded-xl p-3 border border-primary/15">
                <div className="flex items-center justify-center w-8 h-8 bg-card rounded-lg shadow-sm text-primary">
                  <HardDrive className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold leading-none mb-0.5">SSD</p>
                  <p className="text-xs font-semibold text-foreground break-words">{displaySsd}</p>
                </div>
              </div>
            )}
            {displayGpu && (
              <div className="flex items-center gap-2.5 bg-primary/5 rounded-xl p-3 border border-primary/15">
                <div className="flex items-center justify-center w-8 h-8 bg-card rounded-lg shadow-sm text-primary">
                  <Gamepad2 className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold leading-none mb-0.5">GPU</p>
                  <p className="text-xs font-semibold text-foreground break-words">{displayGpu}</p>
                </div>
              </div>
            )}
            {displayScreenSize && (
              <div className="flex items-center gap-2.5 bg-primary/5 rounded-xl p-3 border border-primary/15">
                <div className="flex items-center justify-center w-8 h-8 bg-card rounded-lg shadow-sm text-primary">
                  <Monitor className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[9px] text-muted-foreground uppercase font-bold leading-none mb-0.5">PANTALLA</p>
                  <p className="text-xs font-semibold text-foreground break-words">{displayScreenSize}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Description (native disclosure: keyboard + screen-reader friendly) */}
        <details open className="group border-t border-border pt-4">
          <summary className="flex items-center justify-between w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold text-foreground uppercase tracking-wider">Descripción</span>
            </span>
            <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 font-sans text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
            {product.description}
          </p>
        </details>

        {/* Desktop Buttons */}
        <div className="hidden md:flex flex-col gap-3">
          {product.quantity === 0 ? (
            <NotifyWhenAvailable productId={product.id} productName={product.name} branch={branch} />
          ) : (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onAddToCart}
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-[0.98] active:shadow-md flex items-center justify-center gap-2 group"
              >
                <ShoppingCart className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                Añadir al carrito
              </button>
              <a
                href={productWhatsAppUrl(product, branch, { variantName: selectedVariant?.name })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackContact({
                    location: "product_detail_desktop",
                    product,
                    variant: selectedVariant,
                  })
                }
                className="w-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-medium py-3 rounded-xl transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2 text-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Contactar por WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
