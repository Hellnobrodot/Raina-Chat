import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 3 },
};
export default config;
