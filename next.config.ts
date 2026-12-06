import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  output: "standalone",

  experimental: {
    agentUpgrade: "security",
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "skolhezyikmmibfdafkc.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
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