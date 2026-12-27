import type { NextConfig } from "next";

const previewFontFiles = ['./node_modules/@fontsource/geist/files/geist-latin-{500,800}-normal.woff'];

const reportFonts = [...previewFontFiles, './node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff'];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/young-stars/preview': previewFontFiles,
    '/young-stars/club/preview': previewFontFiles,
    '/chart-builder/preview': previewFontFiles,
    '/comparison-preview': previewFontFiles,
    '/on-off/chart': reportFonts,
    '/opponents/preview': reportFonts,
    '/big-games/clutch/chart': reportFonts,
    '/big-games-preview': previewFontFiles,
    '/big-games/seasons/preview': previewFontFiles,
    '/opponents/compare/preview': ['./public/crests/*.png', ...previewFontFiles],
    '/world-cup/chart': ['./public/crests/*.png', './public/spain.png', ...previewFontFiles],
    '/competitions/chart': ['./public/crests/*.png', './public/spain.png', ...previewFontFiles],
    '/pitch-maps/chart': previewFontFiles,
    '/chemistry/chart': reportFonts,
    '/attacking-threat/chart': previewFontFiles,
    '/shooting/shot-map/chart': previewFontFiles,
    '/shooting/goalkeepers/chart': reportFonts,
    '/chemistry/goal-combinations/chart': reportFonts,
    '/shooting/evolution/chart': reportFonts,
    '/passing/line-breaking/chart': reportFonts,
    '/finishing/chart': previewFontFiles,
    '/movement/chart': ['./public/crests/*.png', ...previewFontFiles],
    '/speed/chart': ['./public/crests/*.png', ...previewFontFiles],
    '/yamal-vs-messi-vs-ronaldo/*/chart': previewFontFiles,
    '/playmaking/chart': previewFontFiles,
    '/passing/chart': previewFontFiles,
    '/defense/chart': previewFontFiles,
    '/shooting/chart': previewFontFiles,
    '/fouls-drawn/chart': previewFontFiles,
    '/cards/match/*/*': [
      './public/crests/*.png', './public/spain.png', './public/yamal-logo.png',
      ...previewFontFiles,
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
