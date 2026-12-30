import type { Viewport } from 'next';
import '@/styles/globals.css';

// The one <html> of the website. The public pages and the app share it, so Next.js moves between them without loading the page
// again. The files are made in English; for the Bangla pages the Worker writes the language into <html> (src/server/site.ts),
// and in the browser each area keeps it right (PublicPage and AppProvider).

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><link rel="preload" href="/fonts/jakarta.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body>{children}</body>
    </html>
  );
}
