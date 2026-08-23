import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pg is a Node-only package and must remain external to the client bundle.
  serverExternalPackages: ["pg"],
  poweredByHeader: false,
};

export default nextConfig;
