import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Provision private runtime state separately from the application bundle.
  outputFileTracingExcludes: {
    "/*": [
      ".admin-password", ".auth/**/*", ".env*", "prisma/*.db*",
      "site-settings.json*", "public/img/card/**/*", "INFO-*.md",
      "public/img/logo/upload-*",
    ],
  },
};

export default nextConfig;
