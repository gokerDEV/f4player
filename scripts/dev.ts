import indexHtml from '../index.html';
import cossHtml from '../coss.html';
import shadcnHtml from '../shadcn.html';
import spectrumHtml from '../spectrum.html';

const port = Number(process.env.PORT ?? 3000);

const server = Bun.serve({
  port,
  development: {
    hmr: true,
    console: true,
  },
  routes: {
    '/': indexHtml,
    '/index.html': indexHtml,
    '/coss.html': cossHtml,
    '/shadcn.html': shadcnHtml,
    '/spectrum.html': spectrumHtml,
    '/r/registry.json': () => new Response(Bun.file('r/registry.json')),
    '/r/coss/f4-player.json': () => new Response(Bun.file('r/coss/f4-player.json')),
    '/r/shadcn/f4-player.json': () => new Response(Bun.file('r/shadcn/f4-player.json')),
    '/r/spectrum/f4-player.json': () => new Response(Bun.file('r/spectrum/f4-player.json')),
  },
});

console.log(`f4player dev server running at ${server.url}`);
console.log(`  Native:   ${server.url}`);
console.log(`  coss ui:  ${server.url}coss.html`);
console.log(`  shadcn:   ${server.url}shadcn.html`);
console.log(`  Spectrum: ${server.url}spectrum.html`);
console.log(`  Registry: ${server.url}r/registry.json`);
