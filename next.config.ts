import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    inlineCss: true,
    optimizePackageImports: ["@astryxdesign/core", "motion", "lucide-react", "pdf-lib"],
  },
};

export default nextConfig;
