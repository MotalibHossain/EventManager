import { files } from '@/art/files';

// The drawings of the website as files: /art/hall.svg, /art/group.svg … They are drawn by code (src/art) and written while building.

export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(files()).map(file => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return new Response(files()[(await params).file], { headers: { 'content-type': 'image/svg+xml' } });
}
