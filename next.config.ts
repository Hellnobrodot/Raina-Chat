import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 3 },
  async rewrites() {
    // Serve Framer's own document and route modules without a second React root.
    return [
      { source: "/", destination: "/framer/home.html" },
      { source: "/pricing", destination: "/framer/pricing.html" },
      { source: "/blog", destination: "/framer/blog.html" },
      {
        source:
          "/:section(products|solutions|blog|about|customers|contact|terms|privacy)/:slug*",
        destination: "/framer/page.html",
      },
    ];
  },
};
export default config;
