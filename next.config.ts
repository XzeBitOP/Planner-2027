import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["pg", "web-push"],
  agentRules: false,
};

export default nextConfig;
