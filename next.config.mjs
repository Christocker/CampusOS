/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Production performance tuning.
  productionBrowserSourceMaps: false, // don't ship source maps to browsers
  compress: true, // gzip responses (on by default, explicit for clarity)

  // Ensure the Prisma query engine + schema are copied into the serverless
  // function bundle on Vercel. Next.js traces JS imports but does NOT copy the
  // native `.so.node` engine on its own; DB calls run from server actions on
  // page routes too, so include the .prisma output across all routes.
  outputFileTracingIncludes: {
    "/**/*": [
      "./node_modules/.prisma/client/**",
      "./prisma/schema.prisma",
    ],
  },

  experimental: {
    // Keep visited pages for 30s so switching tabs back and forth is instant.
    // Saving anything clears them, and the live-update check refreshes the
    // page within seconds when someone else changes data.
    staleTimes: { dynamic: 30 },
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
