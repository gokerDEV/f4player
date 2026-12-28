import { brotliCompressSync, gzipSync } from 'node:zlib';

const MAX_GZIP_BYTES = 12 * 1024; // 12 KB gzipped ceiling (includes all 4 skins)

const targets = [
  { file: 'dist/f4player.js', label: 'Core ESM (f4player.js)', enforce: true },
  { file: 'dist/f4player.iife.js', label: 'Core IIFE (f4player.iife.js)', enforce: true },
  { file: 'dist/adapters/hls.js', label: 'HLS Adapter (adapters/hls.js)', enforce: false },
  { file: 'dist/adapters/flv.js', label: 'FLV Adapter (adapters/flv.js)', enforce: false },
];

let failed = false;

console.log('\nf4Player Bundle Size Report (raw minified | gzip | brotli)\n');

for (const { file, label, enforce } of targets) {
  const bytes = new Uint8Array(await Bun.file(file).arrayBuffer());
  const rawKB = (bytes.length / 1024).toFixed(2);
  const gzipBytes = gzipSync(bytes, { level: 9 }).length;
  const gzipKB = (gzipBytes / 1024).toFixed(2);
  const brotliKB = (brotliCompressSync(bytes).length / 1024).toFixed(2);
  const over = enforce && gzipBytes > MAX_GZIP_BYTES;
  const badge = over ? 'FAIL' : 'PASS';
  if (over) failed = true;

  console.log(
    `  [${badge}] ${label.padEnd(32)} raw: ${rawKB.padStart(6)} KB | gzip: ${gzipKB.padStart(5)} KB | brotli: ${brotliKB.padStart(5)} KB`
  );
}

console.log('');

if (failed) {
  console.error('Bundle budget exceeded!');
  process.exit(1);
}
