import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Apply these headers to all routes in your application
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            // Update 'https://pagead2.googlesyndication.com' to your specific ad provider
            value: "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://pagead2.googlesyndication.com https://adservice.google.com;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;