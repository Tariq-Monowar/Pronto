import type { NextConfig } from "next";
import path from "node:path";
const config: NextConfig = {
  distDir: process.env.NEXT_DIST || ".next",
  turbopack: { root: path.resolve(__dirname) },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] },
    { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] }];
  },
};
export default config;
