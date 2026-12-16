/** @type {import('next').NextConfig} */
const isStaticExport = process.env.NEXT_EXPORT === 'true';

const nextConfig = {
  // images.unoptimized must be true for static exports (no Next.js image
  // optimisation server) and is also enabled in all other environments
  // because this dapp targets wallets/extensions that may not support the
  // /_next/image optimisation endpoint.  The NEXT_EXPORT flag is kept so
  // the intent remains explicit; previously a duplicate key silently
  // discarded it (#1014).
  images: { unoptimized: isStaticExport || true },
  // Never emit source maps in production builds (#808).
  productionBrowserSourceMaps: false,
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.externals = [...(config.externals || []), 'sodium-native'];
      config.resolve.fallback = {
        ...config.resolve.fallback,
        'sodium-native': false,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default nextConfig;
