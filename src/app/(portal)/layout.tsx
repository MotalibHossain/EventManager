import type { Metadata } from 'next';
import { Portal } from '@/components/app/Portal';

// The app for people who are logged in, and the pages that lead into it. The title of each page follows its language, so the
// pages set it themselves (Title in Portal.tsx).

export const metadata: Metadata = { robots: { index: false }, manifest: '/manifest.webmanifest', icons: { apple: '/brand/apple-touch-icon.png' } };

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app contents">
      <Portal>{children}</Portal>
      <noscript><p className="mx-auto my-[20vh] max-w-lg px-6 text-lg">EventManager needs JavaScript. Please switch it on in your browser. / ইভেন্টম্যানেজার চালাতে ব্রাউজারে জাভাস্ক্রিপ্ট চালু করুন।</p></noscript>
    </div>
  );
}
