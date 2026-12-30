import type { NextConfig } from "next";
import { retiredSlugs } from "./src/data/drop";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  // Google and shared links still point at these. Temporary, because the tees may return.
  async redirects() {
    return [...retiredSlugs].map((slug) => ({ source: `/product/${slug}`, destination: "/collections", permanent: false }));
  },
  // Basic browser protection: no other website can show the shop inside its own page.
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
  images: {
    // Few sizes, kept for a month: a resized photo is then nearly always ready to send.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
