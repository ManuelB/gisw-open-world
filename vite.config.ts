import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import { SIGNALING, STATISTICS } from './relays.mjs';
import { licenses } from './scripts/licenses-plugin.mjs';

const relays = process.env.VITE_RELAYS?.split(',') ?? [...new Set([...SIGNALING, ...STATISTICS])];
const CSP = [
  "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:", "media-src 'self' blob:", "font-src 'self' data:", "worker-src 'self' blob:",
  // Also stops the usage metrics MediaPipe would send to Google
  `connect-src 'self' blob: data: ${relays.join(' ')}`, "frame-src https://www.youtube-nocookie.com", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ');

/** The commit, so that feedback says which version it is about. Empty if there is no git. */
function version(): string {
  try { return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return process.env.GITHUB_SHA?.slice(0, 7) ?? ''; }
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version()) },
  plugins: [licenses(), {
    name: 'csp', apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  }],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  test: { include: ['tests/**/*.test.ts'] },
});
