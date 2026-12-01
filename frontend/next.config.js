/** Pages that hold private family data or are only useful when signed in.
 * They must never show up in search results, even if a share link leaks
 * onto a public forum. */
const NOINDEX_PATHS = ["/trees/:path*", "/trees", "/share/:path*", "/join", "/join/:path*", "/pay/:path*", "/checkout/:path*", "/login"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Production image runs `node server.js` from .next/standalone (Dockerfile.prod).
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "http", hostname: "127.0.0.1" },
    ],
  },
  async headers() {
    return NOINDEX_PATHS.map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
    }));
  },
};

module.exports = nextConfig;
