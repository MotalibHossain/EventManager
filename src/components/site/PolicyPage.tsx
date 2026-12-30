'use client';
import { useMemo } from 'react';
import { renamedAll } from '@/site/places';
import type { Block, Policy } from '@/site/policy';
import { Bar } from './Bar';
import { Footer } from './Footer';
import { PublicPage, Say, To, useHere, type PageProps } from './page';

/** "if owner:Text with {owner}" stands there only when the owner is known, and names them. */
function Rule({ text, as: Tag, className }: { text: string; as: 'p' | 'li'; className?: string }) {
  const { show, hide } = useHere(), [, word, key, rest] = text.match(/^(if|unless) (\w+):(.*)$/s) ?? [];
  if (word === 'if' ? !show(key) : word && !hide(key)) return null;
  return <Tag className={className} {...(word === 'if' ? { 'data-if': key } : word ? { 'data-unless': key } : {})}>{(rest ?? text).split(/\{(\w+)\}/).map((x, i) => (i % 2 ? (['email', 'phone', 'whatsapp'].includes(x) ? <To key={i} k={x} className="font-semibold text-sky underline" /> : <Say key={i} k={x} />) : x))}</Tag>;
}

const CELL = 'pr-4 py-3 border-b border-line align-top [overflow-wrap:anywhere] max-tablet:block max-tablet:border-0 max-tablet:p-0';
function Piece({ b }: { b: Block }) {
  if (typeof b === 'string') return <Rule as="p" text={b} className="text-soft" />;
  if ('list' in b) return <ul className="list-disc space-y-2 pl-5 text-soft marker:text-aqua">{b.list.map(x => <Rule key={x} as="li" text={x} />)}</ul>;
  const [names, ...rows] = b.table;
  // On a phone each row of the table becomes a small paragraph.
  return (
    <table className="w-full border-collapse text-left text-[0.97rem]/[1.5] text-soft max-tablet:block">
      <thead className="max-tablet:sr-only"><tr>{names.map(n => <th key={n} scope="col" className="border-b-2 border-aqua py-3 pr-4 align-top font-semibold text-ink">{n}</th>)}</tr></thead>
      <tbody className="max-tablet:block">{rows.map(r => <tr key={r[0]} className="max-tablet:block max-tablet:border-b max-tablet:border-line max-tablet:py-3">{r.map((x, i) => (i ? <td key={i} data-name={`${names[i]}: `} className={`${CELL} max-tablet:[td+&]:mt-1 max-tablet:[td+&]:before:font-semibold max-tablet:[td+&]:before:text-ink max-tablet:[td+&]:before:content-[attr(data-name)]`}>{x}</td> : <th key={i} scope="row" className={`${CELL} w-[27%] font-bold text-ink max-tablet:w-auto`}>{x}</th>))}</tr>)}</tbody>
    </table>
  );
}

function Content({ policy: first }: { policy: Policy }) {
  const { w, site } = useHere(), policy = useMemo(() => renamedAll(first, site), [first, site]);
  return (
    <main id="content">
      <header className="bg-ground pt-[clamp(2.8rem,8vh,5rem)] pb-[clamp(2.2rem,6vh,3.6rem)]"><div className="wrap">
        <h1 className="text-[clamp(2.2rem,1.5rem+2.4vw,3.4rem)]">{policy.title}</h1><p className="mt-3.5 max-w-[44rem] text-[1.12rem] text-soft">{policy.lead}</p>
        <p className="mt-3.5 text-[0.98rem] font-semibold text-soft">{w.updated}: <Say k="date" /></p>
      </div></header>
      <div className="wrap grid grid-cols-[15rem_minmax(0,46rem)] gap-[clamp(2rem,6vw,6rem)] pt-12 pb-[calc(var(--spacing-part)+1rem)] max-tablet:grid-cols-[minmax(0,1fr)] max-tablet:gap-8 max-tablet:pt-8">
        <nav aria-label={w.contents} className="sticky top-[calc(var(--spacing-bar)+1.5rem)] self-start text-[0.97rem] max-tablet:static max-tablet:border-b max-tablet:border-line max-tablet:pb-6.5">
          <h2 className="text-[1.02rem] tracking-normal">{w.contents}</h2>
          <ol className="max-tablet:mt-1.5 max-tablet:columns-2 max-tablet:gap-x-6">{policy.parts.map(x => <li key={x.id} className="mt-2 max-tablet:mt-0 max-tablet:break-inside-avoid max-tablet:py-1"><a className="text-soft no-underline underline-offset-[0.3em] hover:text-ink hover:underline" href={`#${x.id}`}>{x.title}</a></li>)}</ol>
        </nav>
        <div className="space-y-10.5">{policy.parts.map(x => <section key={x.id} id={x.id} className="space-y-3"><h2 className="text-[1.55rem]">{x.title}</h2>{x.body.map((b, i) => <Piece key={i} b={b} />)}</section>)}</div>
      </div>
    </main>
  );
}
export const PolicyPage = ({ policy, ...p }: PageProps & { policy: Policy }) => <PublicPage {...p} title={`${policy.title} - ${p.lang === 'bn' ? 'ইভেন্টম্যানেজার' : 'EventManager'}`} about={policy.lead}><Bar /><Content policy={policy} /><Footer /></PublicPage>;
