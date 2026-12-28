/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // There is a root layout per language, so the 404 page has its own document (src/app/global-not-found.tsx).
  experimental: { globalNotFound: true },
};

module.exports = nextConfig;
