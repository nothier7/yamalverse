import type { NextConfig } from "next";
import { existsSync, readFileSync } from 'node:fs';
import { chancePresetRoot, chanceViews } from './src/app/lib/chanceViews.ts';
import { viewParameters } from './src/app/lib/locale.ts';
import { siteAlternates, siteLanguages } from './src/app/lib/siteLanguages.ts';

const archive = '.next/cache/card-archive.json';
const archiveEnabled = process.env.VERCEL_ENV === 'production' || process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare';

const previewFontFiles = ['./node_modules/@fontsource/geist/files/geist-latin-{500,800}-normal.woff'];

const reportFonts = [...previewFontFiles, './node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff'];

const chanceRoutes = process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare' ? [] :
  siteLanguages.flatMap(lang => chanceViews.map(view => ({
    source: siteAlternates('/chance-creation', lang).canonical,
    destination: chancePresetRoot + '/' + lang + '/' + view,
    view,
  })));

function chanceRewrites() {
  const keys = viewParameters('/chance-creation');
  if (!keys?.includes('view')) throw new Error('Missing Chance Creation filters');
  const selectors = keys.map(key => ({ type: 'query' as const, key }));
  // Next treats blank keys as absent and uses the last repeated view.
  // Only fixed tab paths can land in ISR, never a player or filter value.
  return chanceRoutes.flatMap(({ source, destination, view }) => [
    ...(view === 'partners' ? [{ source, destination, missing: selectors }] : []),
    { source, destination, has: [{ type: 'query' as const, key: 'view', value: view }],
      missing: selectors.filter(({ key }) => key !== 'view') },
  ]);
}

const nextConfig: NextConfig = {
  env: {
    YV_CARD_ARCHIVE: archiveEnabled && existsSync(archive) ? readFileSync(archive, 'utf8') : '{}',
  },
  async redirects() {
    // Internal ISR paths should never become competing public URLs.
    return chanceRoutes.map(({ source, destination, view }) => ({
      source: destination, destination: view === 'partners' ? source : source + '?view=' + view,
      permanent: false,
    }));
  },
  async rewrites() {
    // Older links keep working after a match correction removes an old asset.
    return { beforeFiles: chanceRewrites(), afterFiles: [], fallback: [{
      source: '/card-archive/:id(\\d+)/:version([0-9a-f]{16})/:file',
      destination: '/cards/match/:id/:file',
    }] };
  },
  // Serve local images directly on Workers; no billable image transformations.
  images: { unoptimized: process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare' },
  outputFileTracingIncludes: {
    '/young-stars/preview': previewFontFiles,
    '/young-stars/club/preview': previewFontFiles,
    '/chart-builder/preview': previewFontFiles,
    '/comparison-preview': previewFontFiles,
    '/on-off/chart': reportFonts,
    '/opponents/preview': reportFonts,
    '/big-games/clutch/chart': reportFonts,
    '/big-games-preview': previewFontFiles,
    '/teammates-preview': reportFonts,
    '/big-games/seasons/preview': previewFontFiles,
    '/opponents/compare/preview': ['./public/crests/*.png', ...previewFontFiles],
    '/world-cup/chart': ['./public/crests/*.png', './public/spain.png', ...previewFontFiles],
    '/competitions/chart': ['./public/crests/*.png', './public/spain.png', ...previewFontFiles],
    '/pitch-maps/chart': previewFontFiles,
    '/chemistry/chart': reportFonts,
    '/attacking-threat/chart': previewFontFiles,
    '/shooting/shot-map/chart': [...previewFontFiles,
      ...(process.env.VERCEL_ENV === 'production' && process.env.NEXT_PUBLIC_HOSTING_PLATFORM !== 'cloudflare'
        ? ['./build/shot-posters/*.png'] : [])],
    '/shooting/goalkeepers/chart': reportFonts,
    '/chemistry/goal-combinations/chart': reportFonts,
    '/shooting/evolution/chart': reportFonts,
    '/passing/line-breaking/chart': reportFonts,
    '/finishing/chart': previewFontFiles,
    '/movement/chart': ['./public/crests/*.png', ...previewFontFiles],
    '/speed/chart': ['./public/crests/*.png', ...previewFontFiles],
    '/yamal-vs-messi-vs-ronaldo/*/chart': previewFontFiles,
    '/playmaking/chart': previewFontFiles,
    '/chance-creation/chart': reportFonts,
    '/passing/chart': previewFontFiles,
    '/defense/chart': previewFontFiles,
    '/shooting/chart': previewFontFiles,
    '/fouls-drawn/chart': previewFontFiles,
    '/fouls-drawn/map/chart': reportFonts,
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
