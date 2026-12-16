import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    viewTransition: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    localPatterns: [
      {
        pathname: "/images/**",
      },
      {
        pathname: "/logo/moreltechnology.png",
      },
      {
        pathname: "/laptop.jpeg",
      },
      {
        // Generated blog covers (app/blog/[slug]/opengraph-image.tsx) shown on blog cards.
        pathname: "/blog/*/opengraph-image",
        search: "",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "9000",
      },
      {
        protocol: "https",
        hostname: "minio.sm.novuswise.com",
        port: "9000",
      },
      {
        protocol: "https",
        hostname: "play-lh.googleusercontent.com",
      },
    ],
  },
  async redirects() {
    return [
      // Single host for SEO: www.moreltechnologyrd.com → moreltechnologyrd.com (301).
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.moreltechnologyrd.com" }],
        destination: "https://moreltechnologyrd.com/:path*",
        permanent: true,
      },
      // Merged duplicate blog posts: the old URLs 301 to the post that absorbed them.
      {
        source: "/blog/como-elegir-laptop-2026",
        destination: "/blog/como-elegir-una-laptop",
        permanent: true,
      },
      {
        source: "/blog/mejores-laptops-para-programadores",
        destination: "/blog/laptops-para-programadores-2026",
        permanent: true,
      },
      {
        source: "/garantia",
        destination: "/politicas/garantia",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:all*(svg|jpg|jpeg|png|gif|ico|webp|avif)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },

      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
