import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

// Next.js makes all pages while building (`npm run build`, into the folder out). Cloudflare sends them as they are, and a small
// Worker (src/server) answers everything that needs the database. A page therefore costs almost no computing time, and the
// website fits into the free plan. While working on the website, Next.js runs by itself and passes the addresses below on to
// the Worker, which scripts/dev.mjs starts beside it.

const WORKER = ['/api', '/files', '/e', '/c', '/i', '/r', '/t', '/site'];

export default (phase: string): NextConfig => ({
  reactStrictMode: false,
  poweredByHeader: false,
  // The first page in Bangla stands at /bn/, and its links keep the slash.
  skipTrailingSlashRedirect: true,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  serverExternalPackages: ['@tailwindcss/postcss', 'postcss'],
  turbopack: { root: import.meta.dirname },
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        rewrites: async () => {
          const to = process.env.WORKER_ADDRESS ?? 'http://127.0.0.1:8787';
          return { beforeFiles: [...WORKER.map(p => ({ source: `${p}/:path*`, destination: `${to}${p}/:path*` })), { source: '/:club/:kind(i|c|e|r)/:path*', destination: `${to}/:club/:kind/:path*` }, { source: '/manifest.webmanifest', destination: `${to}/manifest.webmanifest` }], afterFiles: [], fallback: [] };
        },
      }
    : { output: 'export' }),
});
