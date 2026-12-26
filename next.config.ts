import type { NextConfig } from "next";
import { retiredSlugs } from "./src/data/drop";

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  // Google and shared links still point at these. Temporary, because the tees may return.
  async redirects() {
    return [...retiredSlugs].map((slug) => ({ source: `/product/${slug}`, destination: "/collections", permanent: false }));
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
