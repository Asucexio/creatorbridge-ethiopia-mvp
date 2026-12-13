import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
    workerThreads: false,
    cpus: 1,
  },
};

export default nextConfig;
