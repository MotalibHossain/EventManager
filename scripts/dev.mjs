// "npm run dev": runs the website on this computer, at http://localhost:3000, with a test database.
//   Next.js shows the pages, and every change in the code shows at once.
//   The Worker beside it answers what needs the database. Next.js passes those addresses on (next.config.ts).
// "npm run preview" shows the finished website instead, exactly as Cloudflare will send it.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, unwatchFile, watchFile } from 'node:fs';
import { join } from 'node:path';
import { checkNode, devVars, goodPassword, makeEnv, next, readEnv, root, stop, wrangler } from './tools.mjs';

const finished = process.argv.includes('--finished'), port = Number(process.env.PORT) || 3000, inner = Number(process.env.WORKER_PORT) || 8787;
checkNode();
if (makeEnv()) console.log('\nMade the file .env. It holds the super admin and your keys.');
if (!goodPassword(readEnv().ADMIN_PASSWORD)) console.log('\nThe super admin cannot log in yet: open the file .env and write your own ADMIN_PASSWORD.\nEverybody else can create an account and log in.\n');
devVars();
const done = wrangler(['d1', 'migrations', 'apply', 'DB', '--local']);
if (!done.ok) stop(`${done.words}\n\nThe test database could not be prepared.`);
if (finished && !next(['build'], { show: true }).ok) stop('The pages could not be built. The reason stands above.');
// The Worker wants this folder, also before the pages were built for the first time.
if (!existsSync(join(root, 'out'))) mkdirSync(join(root, 'out'));

const all = [];
function run(file, args, env = {}) {
  const p = spawn(process.execPath, [join(root, file), ...args], { cwd: root, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', ...env } });
  all.push(p);
  // One without the other is of no use.
  p.on('exit', code => { end(); process.exitCode ??= code ?? 0; });
}
let over = false;
function end() { if (over) return; over = true; unwatchFile(join(root, '.env')); all.forEach(p => p.kill()); }
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, end);

const worker = (at, more = []) => run('node_modules/wrangler/bin/wrangler.js', ['dev', '--ip', finished ? '0.0.0.0' : '127.0.0.1', '--port', String(at), '--inspector-port', '0', '--show-interactive-dev-session=false', ...more]);
if (finished) worker(port);
else {
  worker(inner, ['--log-level', 'warn', '--var', `DEV_ADDRESS:http://localhost:${port}`]);
  run('node_modules/next/dist/bin/next', ['dev', '--port', String(port)], { WORKER_ADDRESS: `http://127.0.0.1:${inner}` });
}
console.log(`\nThe website: http://localhost:${port}   (Ctrl+C stops it)\n`);
// A change in .env goes into .dev.vars, and the Worker reads that again by itself.
watchFile(join(root, '.env'), { interval: 500 }, () => devVars());
