import type { Metadata } from 'next';
import { PRIVACY, TERMS } from '@/site/policy';
import { WORDS } from '@/site/words';

// The frame of the public pages, and what search engines and WhatsApp read about them. English stands at / and Bangla at /bn.
// The class "site" gives them their basic styles (src/styles/site.css); the app has "app".

type Lang = 'en' | 'bn';
export const Frame = ({ children }: { children: React.ReactNode }) => <div className="site contents">{children}</div>;

/** Links that other websites read need the full address. "npm run deploy" knows it. */
const ADDRESS = process.env.APP_URL?.replace(/\/+$/, '');
export function metadataOf(lang: Lang, at: '' | 'privacy' | 'terms' = ''): Metadata {
  const w = WORDS[lang], policy = at && { privacy: PRIVACY, terms: TERMS }[at][lang], title = policy ? `${policy.title} - ${lang === 'bn' ? 'ইভেন্টম্যানেজার' : 'EventManager'}` : w.title, description = policy ? policy.lead : w.about, here = `${lang === 'bn' ? '/bn/' : '/'}${at}`;
  return {
    metadataBase: ADDRESS ? new URL(ADDRESS) : undefined,
    manifest: '/manifest.webmanifest', icons: { apple: '/brand/apple-touch-icon.png' }, twitter: { card: 'summary_large_image' },
    openGraph: { title, description, type: 'website', locale: lang === 'bn' ? 'bn_BD' : 'en_GB', ...(ADDRESS ? { url: ADDRESS + here, images: [{ url: `${ADDRESS}/brand/share.png`, width: 1200, height: 630 }] } : {}) },
    ...(ADDRESS ? { alternates: { canonical: ADDRESS + here, languages: { en: `${ADDRESS}/${at}`, bn: `${ADDRESS}/bn/${at}` } } } : {}),
  };
}
