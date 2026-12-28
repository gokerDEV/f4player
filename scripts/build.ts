import type { BunPlugin } from 'bun';
import { rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });

// Step 1: Minify player.css upfront using Bun's spec-compliant CSS minifier
const cssBuild = await Bun.build({
  entrypoints: ['src/player.css'],
  minify: true,
});
if (!cssBuild.success || !cssBuild.outputs[0]) {
  for (const log of cssBuild.logs) console.error(log);
  process.exit(1);
}
const minifiedCss = (await cssBuild.outputs[0].text()).trim();

const inlineMinifiedCssPlugin: BunPlugin = {
  name: 'inline-minified-css',
  setup(build) {
    build.onResolve({ filter: /player\.css$/ }, () => ({
      path: 'player.css',
      namespace: 'f4-min-css',
    }));
    build.onLoad({ filter: /.*/, namespace: 'f4-min-css' }, () => ({
      contents: `export default ${JSON.stringify(minifiedCss)};`,
      loader: 'js',
    }));
  },
};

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
    plugins: [inlineMinifiedCssPlugin],
  }),
  Bun.build({
    entrypoints: ['src/index.ts'],
    outdir: 'dist',
    naming: 'f4player.iife.js',
    format: 'iife',
    target: 'browser',
    minify: true,
    sourcemap: 'linked',
    plugins: [inlineMinifiedCssPlugin],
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
