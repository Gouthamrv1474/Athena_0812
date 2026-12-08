import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  // Tunnel hosts (ngrok / cloudflared) must be allowed for dev assets + server actions.
  allowedDevOrigins: ["*.ngrok-free.dev", "*.trycloudflare.com"],
  experimental: {
    serverActions: { allowedOrigins: ["*.ngrok-free.dev", "*.trycloudflare.com"] },
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Old forecast step URLs (before the 9-step flow) keep working.
  async redirects() {
    return [
      { source: "/forecast/:id/configuration", destination: "/forecast/:id/scope", permanent: false },
      { source: "/forecast/:id/market", destination: "/forecast/:id/market-estimation", permanent: false },
      { source: "/forecast/:id/penetration", destination: "/forecast/:id/launch-details", permanent: false },
      { source: "/forecast/:id/pricing", destination: "/forecast/:id/demand-revenue", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        // Preserve Next's native CSS Module processing and exported class names.
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
