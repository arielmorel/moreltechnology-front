import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, CheckCircle2, CreditCard, Gift, MapPin, ShieldCheck, Truck } from "lucide-react";
import { getAllOfferProducts } from "@/lib/api";
import { getBlackFridayDeals } from "@/lib/black-friday";
import { CHRISTMAS_CAMPAIGN, getChristmasState } from "@/lib/christmas";
import { branches } from "@/lib/data/branches";
import { LAPTOP_USES } from "@/lib/laptops";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";
import { productUrl } from "@/lib/utils";
import { productImageUrl } from "@/lib/product-images";
import { BlackFridayDeals } from "@/components/black-friday/black-friday-deals";
import { WhatsAppDropdown } from "@/components/whatsapp-dropdown";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// Offers and the campaign state change over time; refresh the page every 30 minutes.
export const revalidate = 1800;

const SITE_URL = "https://moreltechnologyrd.com";

const faqs = [
  {
    q: "¿Hasta cuándo están las ofertas de Navidad y Año Nuevo?",
    a: `Las ofertas de Navidad y Año Nuevo están vigentes hasta el ${CHRISTMAS_CAMPAIGN.endLabel}, hora de República Dominicana, o hasta agotar existencias. Solo mostramos laptops con un precio de oferta menor que su precio regular.`,
  },
  {
    q: "¿Las laptops en oferta tienen garantía?",
    a: "Sí. Toda laptop incluye garantía por escrito, indicada en su ficha: por lo general, 12 meses en nuevas y 6 meses en usadas certificadas.",
  },
  {
    q: "¿Puedo financiar mi compra?",
    a: "Sí. Ofrecemos financiamiento con varias entidades; necesitas tu cédula y comprobante de ingresos. Un asesor te explica las opciones por WhatsApp.",
  },
  {
    q: "¿Llega a tiempo para Navidad si compro por envío?",
    a: "Enviamos a todas las provincias por MetroPac, Caribe Pack y BM Cargo, y hay delivery en Santo Domingo y Santiago. Los tiempos dependen del destino y de la fecha: confirma por WhatsApp antes de pagar si necesitas recibirla en un día específico.",
  },
  {
    q: "¿Cómo puedo pagar?",
    a: "Aceptamos tarjetas de crédito y débito (Visa, MasterCard, American Express), efectivo y transferencia bancaria.",
  },
];

function copyFor(state: ReturnType<typeof getChristmasState>) {
  if (state === "ended") {
    return {
      title: "Navidad y Año Nuevo 2026 en RD terminó | Morel Technology",
      description:
        "Las ofertas de Navidad y Año Nuevo 2026 ya terminaron. Mira las laptops disponibles en Morel Technology con garantía escrita, financiamiento y envío a todo el país.",
    };
  }
  return {
    title: "Ofertas de Navidad y Año Nuevo en Laptops | Morel Technology",
    description: `Laptops en oferta en RD hasta el 6 de enero: nuevas y usadas con garantía escrita, financiamiento y envío a todo el país. Tiendas en Santo Domingo y Santiago.`,
  };
}

export function generateMetadata(): Metadata {
  const { title, description } = copyFor(getChristmasState());
  return {
    title,
    description,
    alternates: { canonical: CHRISTMAS_CAMPAIGN.slug },
    openGraph: {
      type: "website",
      locale: "es_DO",
      siteName: "Morel Technology",
      url: CHRISTMAS_CAMPAIGN.slug,
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function NavidadPage() {
  const state = getChristmasState();
  const isActive = state === "active";

  const products = isActive ? await getAllOfferProducts() : [];
  const deals = getBlackFridayDeals(products);
  const maxPercent = deals.reduce(
    (max, p) => Math.max(max, Math.round(((p.originalPrice! - p.price) / p.originalPrice!) * 100)),
    0
  );

  const santiago = branches.find((b) => b.id === "mts");

  const itemListSchema =
    deals.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Ofertas de Navidad y Año Nuevo en laptops",
          numberOfItems: deals.length,
          itemListElement: deals.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Product",
              name: product.name,
              image: productImageUrl(product.slug, product.images[0]),
              description: product.description,
              brand: { "@type": "Brand", name: product.brand },
              sku: product.sku || product.id,
              offers: {
                "@type": "Offer",
                priceCurrency: product.prices[0]?.currency || "DOP",
                price: product.price,
                availability: "https://schema.org/InStock",
                url: `${SITE_URL}${productUrl(product.slug)}`,
              },
            },
          })),
        }
      : null;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Navidad y Año Nuevo", item: `${SITE_URL}${CHRISTMAS_CAMPAIGN.slug}` },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };

  const whatsappMessage =
    "Hola, quiero información sobre las ofertas de laptops de Navidad y Año Nuevo. ¿Qué modelos tienen disponibles?";

  return (
    <div className="min-h-screen bg-background">
      {itemListSchema && (
        <script id="navidad-itemlist-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      )}
      <script id="navidad-breadcrumb-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script id="navidad-faq-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <div className="bg-muted/30 pb-4 pt-20">
        <div className="container mx-auto px-4 md:px-6">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground" aria-label="Ruta de navegación">
            <Link href="/" className="transition-colors hover:text-primary">Inicio</Link>
            <span>/</span>
            <span className="font-medium text-foreground">Navidad y Año Nuevo</span>
          </nav>
        </div>
      </div>

      <section className="relative isolate overflow-hidden bg-zinc-950 text-white">
        <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-red-600/25 blur-[110px]" />
        <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-[110px]" />
        <div className="container relative mx-auto px-4 pb-16 pt-14 md:px-6 md:pb-24 md:pt-20">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-red-300">
              <Gift className="h-4 w-4" />
              {CHRISTMAS_CAMPAIGN.name}
            </div>
            <h1 className="text-4xl font-black leading-[1.05] tracking-tight md:text-6xl">
              Ofertas de <span className="text-red-400">Navidad y Año Nuevo</span> en Laptops
            </h1>
            <p className="mt-6 text-base leading-relaxed text-white/70 md:text-lg">
              {isActive
                ? `Regala o estrena laptop estas fiestas. Laptops nuevas y usadas certificadas con precio de oferta real hasta el ${CHRISTMAS_CAMPAIGN.endLabel}, con garantía escrita, financiamiento y envío a todo el país.`
                : "Las ofertas de Navidad y Año Nuevo 2026 terminaron. Seguimos con laptops nuevas y usadas certificadas, con garantía escrita, financiamiento y envío a todo el país."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {isActive && deals.length > 0 ? (
                <a
                  href="#ofertas"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-red-500 px-6 text-sm font-bold text-white shadow-lg shadow-red-500/25 transition-colors hover:bg-red-600"
                >
                  Ver laptops en oferta
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href="/laptops"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-red-500 px-6 text-sm font-bold text-white shadow-lg shadow-red-500/25 transition-colors hover:bg-red-600"
                >
                  Ver laptops disponibles
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <WhatsAppDropdown message={whatsappMessage} className="h-12 rounded-xl px-6 text-sm font-bold">
                Consultar por WhatsApp
              </WhatsAppDropdown>
            </div>
            <dl className="mt-10 grid max-w-2xl grid-cols-2 gap-x-3 gap-y-5 border-t border-white/10 pt-6 sm:grid-cols-4">
              {[
                { label: "Vigencia", value: isActive ? `Hasta el 6 ene 2027` : "Finalizada" },
                { label: "Ofertas", value: isActive && deals.length > 0 ? `${deals.length} laptops` : "Consulta" },
                { label: "Descuentos", value: isActive && maxPercent > 0 ? `Hasta -${maxPercent}%` : "Reales" },
                { label: "Cobertura", value: "Envío nacional" },
              ].map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">{stat.label}</dt>
                  <dd className="mt-1 text-sm font-bold">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {isActive && deals.length > 0 && (
        <section id="ofertas" className="scroll-mt-24 py-14 md:py-20">
          <div className="container mx-auto px-4 md:px-6">
            <h2 className="text-3xl font-black tracking-tight md:text-4xl">Laptops en oferta de fin de año</h2>
            <p className="mb-8 mt-2 max-w-2xl text-muted-foreground">
              Equipos del inventario de Santo Domingo con un precio de oferta menor que el regular.
              {santiago && (
                <>
                  {" "}¿Estás en el Cibao?{" "}
                  <Link href="/catalogo/mts?offers=true" className="font-semibold text-primary underline-offset-4 hover:underline">
                    Mira las ofertas de la sucursal de Santiago
                  </Link>
                  .
                </>
              )}
            </p>
            <BlackFridayDeals deals={deals} />
          </div>
        </section>
      )}

      <section className="border-t bg-muted/20 py-14 md:py-20">
        <div className="container mx-auto px-4 md:px-6">
          <h2 className="text-3xl font-black tracking-tight md:text-4xl">¿Para quién es la laptop?</h2>
          <p className="mb-8 mt-2 max-w-2xl text-muted-foreground">
            Elige según quién la va a usar. Cada categoría tiene equipos con garantía escrita y financiamiento.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LAPTOP_USES.map((use) => (
              <Link
                key={use.id}
                href={use.href}
                className="group rounded-2xl border border-border/60 bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-red-500/40 hover:shadow-md"
              >
                <h3 className="text-lg font-bold">{use.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{use.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Ver laptops
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="container mx-auto grid gap-5 px-4 md:grid-cols-4 md:px-6">
          {[
            { icon: ShieldCheck, title: "Garantía escrita", text: "Indicada en la ficha de cada equipo: por lo general 12 meses en nuevas y 6 en usadas." },
            { icon: CreditCard, title: "Financiamiento", text: "Con cédula y comprobante de ingresos. Te explicamos las opciones por WhatsApp." },
            { icon: Truck, title: "Envío a todo el país", text: "MetroPac, Caribe Pack y BM Cargo; delivery en Santo Domingo y Santiago." },
            { icon: MapPin, title: "Dos sucursales", text: "Santo Domingo (Villa Mella) y Santiago (Plaza Pamela 3). Lunes a sábado, 9 AM a 7 PM." },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-border/60 bg-card p-5">
              <item.icon className="mb-3 h-6 w-6 text-red-500" />
              <h3 className="font-bold">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t bg-muted/20 py-14 md:py-20">
        <div className="container mx-auto max-w-3xl px-4 md:px-6">
          <h2 className="mb-6 text-3xl font-black tracking-tight md:text-4xl">Preguntas frecuentes</h2>
          <Accordion className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={faq.q}
                value={`navidad-faq-${index}`}
                className="overflow-hidden rounded-2xl border border-border/50 bg-card px-6"
              >
                <AccordionTrigger className="py-6 text-left font-semibold hover:no-underline">{faq.q}</AccordionTrigger>
                <AccordionContent className="pb-6 leading-relaxed text-muted-foreground">{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ¿Dudas? Escríbenos por WhatsApp.
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4" />
              Consulta los horarios de atención en días festivos.
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
