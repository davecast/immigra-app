import type { NextConfig } from "next";
import { envConfig } from "@/config/env";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return [
      {
        source: "/python-api/:path*",
        destination: `${envConfig.backendUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
