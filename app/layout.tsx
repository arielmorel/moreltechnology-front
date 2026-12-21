import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { SiteChrome } from "@/components/site-chrome";
import { ClientProviders } from "@/components/client-providers";
import { GtmScript, GtmNoscript } from "@/components/analytics/gtm-script";
import { GtmPageView } from "@/components/analytics/gtm-page-view";
import { ConsentModeScript } from "@/components/analytics/consent-mode-script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = "https://moreltechnologyrd.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Morel Technology - Laptops en República Dominicana",
  description: "Laptops nuevas y usadas con garantía en RD. Estudio, trabajo y gaming con atención por WhatsApp.",
  keywords: ["laptops RD", "laptops en santo domingo", "laptop gamer republica dominicana", "laptops usadas RD", "Morel Technology", "tienda de laptops", "comprar laptop RD"],
  authors: [{ name: "Morel Technology" }],
  creator: "Morel Technology",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { media: "(max-width: 768px)", url: "/favicon-16.png", sizes: "16x16" },
      { url: "/favicon-32.png", sizes: "32x32" },
    ],
    apple: "/apple-touch-icon.png",
  },
  // No canonical/og:url here on purpose: every route inherits root metadata, so a
  // canonical of "/" would tell Google that every page without its own metadata is
  // a duplicate of the home page. Each page declares its own `alternates.canonical`.
  openGraph: {
    type: "website",
    locale: "es_DO",
    title: "Morel Technology - Laptops en República Dominicana",
    description: "Laptops nuevas y usadas con garantía en RD. Estudio, trabajo y gaming con atención por WhatsApp.",
    siteName: "Morel Technology",
    // og:image comes from app/opengraph-image.tsx (or a closer opengraph-image per route).
  },
  // Only the card type: X falls back to each page's og:title/og:description/og:image,
  // so pages don't inherit the home page's title and image.
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <ConsentModeScript />
        <GtmScript />
        {/* Preconnect to external origins */}
        <link rel="preconnect" href="https://minio.sm.novuswise.com" />
        <link rel="preconnect" href="https://images.unsplash.com" />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-primary/30">
        <GtmNoscript />
        <GtmPageView />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <SiteChrome>
            <Navbar />
          </SiteChrome>
          <main className="flex-1 flex flex-col pt-0">
            {children}
          </main>
          <SiteChrome>
            <Footer />
          </SiteChrome>
          <ClientProviders />
        </ThemeProvider>
      </body>
    </html>
  );
}
