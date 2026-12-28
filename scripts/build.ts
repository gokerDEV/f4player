import { rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });

// Step 1: Regenerate minified CSS TypeScript module from src/player.css
await import('./build-css.js');

// Step 2: Bundle Core (ESM + IIFE) and optional lazy adapters
const results = await Promise.all([
  Bun.build({
    entrypoints: ['src/index.ts'],
    outdir: 'dist',
    naming: 'f4player.js',
    format: 'esm',
    target: 'browser',
    minify: true,
    sourcemap: 'linked',
  }),
  Bun.build({
    entrypoints: ['src/index.ts'],
    outdir: 'dist',
    naming: 'f4player.iife.js',
    format: 'iife',
    target: 'browser',
    minify: true,
    sourcemap: 'linked',
  }),
  Bun.build({
    entrypoints: ['src/adapters/hls.ts', 'src/adapters/flv.ts'],
    outdir: 'dist/adapters',
    format: 'esm',
    target: 'browser',
    minify: true,
    sourcemap: 'linked',
  }),
]);

for (const res of results) {
  if (!res.success) {
    for (const log of res.logs) console.error(log);
    process.exit(1);
  }
}

console.log('Built dist/ bundles with Bun.');
