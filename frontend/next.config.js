/** Pages that hold private family data or are only useful when signed in.
 * They must never show up in search results, even if a share link leaks
 * onto a public forum. */
const NOINDEX_PATHS = ["/trees/:path*", "/trees", "/share/:path*", "/join", "/join/:path*", "/pay/:path*", "/checkout/:path*", "/login", "/login/:path*", "/staf", "/staf/:path*", "/qa", "/qa/:path*", "/akun"];

/** Where the Next server can reach the API (dev only: in production nginx
 * sends /api/ to Django before Next sees it). */
const API_FOR_REWRITES = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE || "").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // One 404 page for every unmatched URL: the app has three root layouts (03-file-conventions/not-found.md).
  experimental: { globalNotFound: true },
  // Production image runs `node server.js` from .next/standalone (Dockerfile.prod).
  output: "standalone",
  // The preview cards read these at run time (lib/og-image.tsx).
  outputFileTracingIncludes: { "/**": ["./lib/og-fonts/*.ttf"] },
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
    ],
  },
  // Blog images live at /api/blog/images/<id>/ (same-origin in production);
  // in dev the API is on another port, so pass them through.
  async rewrites() {
    if (!/^https?:\/\//.test(API_FOR_REWRITES)) return [];
    return [{ source: "/api/blog/images/:id", destination: `${API_FOR_REWRITES}/blog/images/:id/` }];
  },
  async headers() {
    return NOINDEX_PATHS.map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
    }));
  },
};

module.exports = nextConfig;
