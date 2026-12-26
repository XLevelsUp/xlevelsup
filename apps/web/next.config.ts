import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

// Monorepo: secrets live in the repo-root .env.local, but Next only reads env files from apps/web. Fill in any root values that aren't already set (apps/web and real env vars still win).
for (const file of ['.env.local', '.env']) {
  const p = path.resolve(process.cwd(), '..', '..', file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const nextConfig: NextConfig = {
  experimental: {
    optimizeCss: true,
    // Put the (small, Tailwind) CSS straight into the HTML so the first paint doesn't wait on separate stylesheet requests.
    inlineCss: true,
  },
  // AVIF first (about 20–30% smaller than WebP at the same look), WebP for browsers without AVIF. Cached for 30 days.
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    // Blog featured images, uploaded from the admin app's Blog management. Only the public blog-images bucket.
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/blog-images/**' }],
  },
  // Old service URLs → new service pages. Permanent (308) so Google passes rankings to the new URL. Add each one only once its new page exists.
  async redirects() {
    return [
      { source: '/solutions/marketing-architecture', destination: '/solutions/websites', permanent: true },
      { source: '/solutions/search-engineering', destination: '/solutions/growth-systems', permanent: true }, // merged into Growth Systems
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
