/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // There is a root layout per language, so the 404 page has its own document (src/app/global-not-found.tsx).
  experimental: { globalNotFound: true },
  // Its many small modules end up twice on the page, and it complains. In one file, once.
  turbopack: { resolveAlias: { mediabunny: "./node_modules/mediabunny/dist/bundles/mediabunny.mjs" } },
};

module.exports = nextConfig;
