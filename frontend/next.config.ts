import type { NextConfig } from "next";

const BACKEND_URL =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://dine-ai-backend-fhagaeh8fehkaxgt.austriaeast-01.azurewebsites.net"
    : "http://localhost:3001");

const nextConfig: NextConfig = {
  // Lets devices on the LAN (e.g. testing on a phone) load JS chunks from
  // the dev server — Next.js blocks cross-origin dev asset requests by
  // default, which otherwise silently breaks React hydration.
  allowedDevOrigins: ["192.168.8.200", "*.loca.lt"],
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${BACKEND_URL}/api/v1/:path*`,
      },
      {
        source: "/socket.io/:path*",
        destination: `${BACKEND_URL}/socket.io/:path*`,
      },
    ];
  },
};

export default nextConfig;
