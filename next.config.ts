import type { NextConfig } from "next";

const STATIC_CACHE = [
  { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    inlineCss: true,
    optimizePackageImports: ["@astryxdesign/core", "motion", "lucide-react", "pdf-lib"],
  },
  async headers() {
    return [
      // Pages were once sent with the image rule above (cached a year); browsers without this cookie clear their cache once
      {
        source: "/:path*",
        missing: [{ type: "cookie", key: "uv-cache", value: "2" }],
        headers: [
          { key: "Clear-Site-Data", value: "\"cache\"" },
          { key: "Set-Cookie", value: "uv-cache=2; Path=/; Max-Age=31536000; SameSite=Lax; Secure" },
        ],
      },
      { source: "/people/:path+", headers: STATIC_CACHE },
      { source: "/campus/:path+", headers: STATIC_CACHE },
      { source: "/marketplace/:path+", headers: STATIC_CACHE },
      { source: "/lost-found/:path+", headers: STATIC_CACHE },
      { source: "/accommodation/:path+", headers: STATIC_CACHE },
      { source: "/logos/:path+", headers: STATIC_CACHE },
      { source: "/pets/:path+", headers: STATIC_CACHE },
      { source: "/boopface/:path+", headers: STATIC_CACHE },
      { source: "/maplibre/:path+", headers: STATIC_CACHE },
    ];
  },
};

export default nextConfig;
