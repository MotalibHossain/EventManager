import tailwind from '@tailwindcss/postcss';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import postcss from 'postcss';

// The style sheet of the guest pages, with a fixed address, because the Worker writes those pages and cannot know the names
// that Next.js gives to its own files.

export const dynamic = 'force-static';

export async function GET() {
  const from = join(process.cwd(), 'src/styles/guest.css'), { css } = await postcss([tailwind({ optimize: true })]).process(await readFile(from, 'utf8'), { from });
  return new Response(css, { headers: { 'content-type': 'text/css; charset=utf-8' } });
}
