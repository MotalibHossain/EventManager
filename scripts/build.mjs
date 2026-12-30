// "npm run build": makes the pages, into the folder out.
import { next } from './tools.mjs';

process.exitCode = next(['build'], { show: true }).ok ? 0 : 1;
