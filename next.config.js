/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  cacheComponents: true,
  experimental: {
    serverMinification: true,
  },
  // Slike sajta su AVIF; pregledač bez podrške (stariji iPhone, prikaz linka na mrežama) dobija WebP
  async rewrites() {
    const missing = [{ type: "header", key: "accept", value: ".*image/avif.*" }];
    return {
      beforeFiles: [
        { source: "/images/:name.avif", missing, destination: "/images/:name.webp" },
        { source: "/logo.avif", missing, destination: "/logo.webp" },
      ],
    };
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "api.nesakomerckeramika.com",
        pathname: "/**",
      },
    ],
  },
};

module.exports = nextConfig;
