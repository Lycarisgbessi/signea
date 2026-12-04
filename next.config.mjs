/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // pdfjs-dist tente de charger le module Node "canvas" côté serveur — inutile ici
    config.resolve.alias.canvas = false;
    // pdf.js utilise des top-level await (supportés par tous les navigateurs visés)
    config.experiments = { ...config.experiments, topLevelAwait: true };
    return config;
  },
};

export default nextConfig;
