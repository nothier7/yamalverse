import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/comparison-preview': ['./node_modules/@fontsource/geist/files/geist-latin-{500,800}-normal.woff'],
    '/cards/match/*/*': [
      './public/crests/*.png', './public/spain.png', './public/yamal-logo.png',
      './node_modules/@fontsource/geist/files/geist-latin-{500,800}-normal.woff',
    ],
  },
  // Optimize barrel file imports - auto-transforms to direct imports at build time (bundle-barrel-imports)
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@headlessui/react',
      '@radix-ui/react-dropdown-menu',
    ],
  },
  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ],
      },
    ];
  },
};

export default nextConfig;
