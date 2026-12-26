import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The address opens the office. The public site is one click away, at /site.
  redirects: async () => [{ source: "/", destination: "/admin", permanent: false }],
  // Several projects sit side by side; without this Next guesses the wrong root folder.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
