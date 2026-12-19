import nextConstants from "next/constants.js";

const { PHASE_DEVELOPMENT_SERVER } = nextConstants;

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      {
        source: "/NAFIJ-ISLAM-RESUME.pdf",
        destination: "/resume/Nafij-Islam-Resume.pdf",
        permanent: true,
      },
      {
        source: "/Nafij.pdf",
        destination: "/resume/Nafij-Islam-Resume.pdf",
        permanent: true,
      },
    ];
  },
});

export default nextConfig;
