import type { Lang } from '@/cards/types';
import { drawn, isOriginal, logoUrl, said, type Site } from '@/lib/site';

/** The logo of the website: the drawn one, or the own picture or sign with the name beside it. All pages use this one. */
export function SiteLogo({ site: s, lang, dark, className = 'h-8' }: { site: Site; lang: Lang; dark?: boolean; className?: string }) {
  const name = said(s.name, lang);
  if (isOriginal(s)) return <img src={drawn(s, `/brand/logo-${lang === 'bn' ? 'bangla-' : ''}${dark ? 'on-dark' : 'colour'}.svg`)} alt={name} className={`${className} w-auto`} width="194" height="36" />;
  return (
    <span className="flex items-center gap-2.5 text-[1.2rem] leading-tight font-bold">
      {s.logo ? <span className={`${className} grid place-items-center rounded-md bg-white p-0.5`}><img src={logoUrl(s)} alt={s.withName ? '' : name} className="h-full w-auto" /></span> : <img src={drawn(s, `/brand/symbol${dark ? '-on-dark' : ''}.svg`)} alt="" className={`${className} w-auto`} />}
      {(!s.logo || s.withName) && <span>{name}</span>}
    </span>
  );
}
