import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["onnxruntime-node"],
  outputFileTracingIncludes: {
    "/api/matching":
      process.env.EXPERTHUB_HOSTED_SEMANTIC === "true"
        ? [
            "./.matching-local/models/Xenova/multilingual-e5-small/**/*",
            `./node_modules/onnxruntime-node/bin/napi-v6/${process.platform}/${process.arch}/*`,
          ]
        : [],
  },
  outputFileTracingExcludes: {
    "/api/matching": ["linux", "win32", "darwin"]
      .filter((platform) => platform !== process.platform)
      .map((platform) => `./node_modules/onnxruntime-node/bin/napi-v6/${platform}/**/*`),
  },
  async headers() {
    const protectedRoutes = [
      "/auth/:path*",
      "/account/:path*",
      "/bookings/:path*",
      "/book/:slug/checkout",
    ];
    return [
      {
        source: "/fonts/inter-5.3.2/:font*.woff2",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      ...protectedRoutes
        .flatMap((source) => [source, `/en${source}`])
        .map((source) => ({
          source,
          headers: [
            { key: "Cache-Control", value: "private, no-store, max-age=0" },
            { key: "X-Robots-Tag", value: "noindex, nofollow" },
          ],
        })),
    ];
  },
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
