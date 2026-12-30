import { useId, type SVGProps } from 'react';
import { FONTS } from './fonts';
import type { Gradient, Layer, Op } from './types';

/** Where a picture named in a design is served from. `thumb` is a small version for lists. */
export const imageUrl = (src: string, thumb = false) =>
  /^(data|blob):/.test(src) ? src : src.startsWith('/') ? (thumb ? src.replace(/\.png$/, '-small.png') : src) : `/files/${src}${thumb ? '?s=thumb' : ''}`;

type Props = {
  layers: Layer[];
  w: number;
  h: number;
  /** Extra millimetres shown outside the card edge. */
  bleed?: number;
  thumb?: boolean;
  label?: string;
  children?: React.ReactNode;
} & Omit<SVGProps<SVGSVGElement>, 'width' | 'height'>;

/** One side of a card as vector graphics: sharp at any zoom, and what the editor works on. */
export function CardSvg({ layers, w, h, bleed = 0, thumb, label, children, ...rest }: Props) {
  const id = useId().replace(/[^\w-]/g, '');
  return (
    <svg viewBox={`${-bleed} ${-bleed} ${w + 2 * bleed} ${h + 2 * bleed}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest}>
      {layers.map((l, i) => (
        <g key={l.id} data-part={l.id} opacity={l.opacity === 1 ? undefined : l.opacity} transform={l.rotate ? `rotate(${l.rotate} ${l.box.x + l.box.w / 2} ${l.box.y + l.box.h / 2})` : undefined}>
          {l.ops.map((op, j) => <Draw key={j} op={op} id={`${id}-${i}-${j}`} thumb={thumb} />)}
        </g>
      ))}
      {children}
    </svg>
  );
}

function Draw({ op, id, thumb }: { op: Op; id: string; thumb?: boolean }) {
  const clip = op.k !== 'text' && op.clip ? <clipPath id={`${id}c`}><path d={op.clip} /></clipPath> : null;
  const clipPath = clip ? `url(#${id}c)` : undefined;
  if (op.k === 'text')
    return (
      <text x={op.x} y={op.y} fontSize={op.size} fill={op.fill} textAnchor={op.anchor} letterSpacing={op.track ? op.track * op.size : undefined} xmlSpace="preserve"
        style={{ fontFamily: `"${FONTS[op.font].family}"`, fontWeight: op.weight, fontStretch: `${op.width}%` }}>
        {op.s}
      </text>
    );
  if (op.k === 'image')
    return <>{clip}<g clipPath={clipPath}><image href={imageUrl(op.src, thumb)} x={op.x} y={op.y} width={op.w} height={op.h} preserveAspectRatio={op.fit ? 'xMidYMid meet' : 'none'} /></g></>;
  const blend = op.fill && typeof op.fill !== 'string' ? op.fill : null;
  return (
    <>
      {clip}
      {blend && <Blend id={`${id}g`} g={blend} />}
      <path d={op.d} clipPath={clipPath} fill={blend ? `url(#${id}g)` : ((op.fill as string) ?? 'none')} stroke={op.stroke} strokeWidth={op.stroke ? op.sw : undefined} strokeDasharray={op.dash?.join(' ')} strokeLinejoin="round" strokeLinecap="round" />
    </>
  );
}

const Blend = ({ id, g }: { id: string; g: Gradient }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2}>
    {g.stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
  </linearGradient>
);
