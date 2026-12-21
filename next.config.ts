import type { NextConfig } from "next";
const config: NextConfig = {
  output: process.env.VERCEL ? undefined : "export",
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 3 },
};
export default config;
