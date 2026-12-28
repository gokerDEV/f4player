import { mkdirSync } from 'node:fs';

const REGISTRY_BASE = 'https://ui.goker.dev';

const [hookCode, cossCode, shadcnCode, spectrumCode] = await Promise.all([
  Bun.file('registry/shared/use-f4-player.ts').text(),
  Bun.file('registry/coss/f4-player.tsx').text(),
  Bun.file('registry/shadcn/f4-player.tsx').text(),
  Bun.file('registry/spectrum/f4-player.tsx').text(),
]);

const cossItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'f4-player',
  type: 'registry:component',
  title: 'f4Player (coss ui)',
  description:
    'Zero-player-dependency HTML5 video player built with coss ui (Base UI + Tailwind CSS) primitives and the useF4Player hook.',
  author: 'goker <https://goker.me>',
  dependencies: ['lucide-react'],
  registryDependencies: ['@coss/button', '@coss/slider', '@coss/menu'],
  files: [
    {
      path: 'registry/shared/use-f4-player.ts',
      type: 'registry:hook',
      target: 'hooks/use-f4-player.ts',
      content: hookCode,
    },
    {
      path: 'registry/coss/f4-player.tsx',
      type: 'registry:component',
      target: 'components/f4-player.tsx',
      content: cossCode,
    },
  ],
};

const shadcnItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'f4-player',
  type: 'registry:component',
  title: 'f4Player (shadcn/ui)',
  description:
    'Zero-player-dependency HTML5 video player built with shadcn/ui (Base UI + Tailwind CSS) primitives and the useF4Player hook.',
  author: 'goker <https://goker.me>',
  dependencies: ['lucide-react'],
  registryDependencies: ['button', 'slider', 'dropdown-menu'],
  files: [
    {
      path: 'registry/shared/use-f4-player.ts',
      type: 'registry:hook',
      target: 'hooks/use-f4-player.ts',
      content: hookCode,
    },
    {
      path: 'registry/shadcn/f4-player.tsx',
      type: 'registry:component',
      target: 'components/f4-player.tsx',
      content: shadcnCode,
    },
  ],
};

const spectrumItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'f4-player',
  type: 'registry:component',
  title: 'f4Player (React Spectrum 2)',
  description:
    'Zero-player-dependency HTML5 video player built with Adobe React Spectrum 2 (@react-spectrum/s2) and the useF4Player hook.',
  author: 'goker <https://goker.me>',
  dependencies: ['@react-spectrum/s2'],
  registryDependencies: [],
  files: [
    {
      path: 'registry/shared/use-f4-player.ts',
      type: 'registry:hook',
      target: 'components/use-f4-player.ts',
      content: hookCode,
    },
    {
      path: 'registry/spectrum/f4-player.tsx',
      type: 'registry:component',
      target: 'components/f4-player.tsx',
      content: spectrumCode,
    },
  ],
};

const rootRegistry = {
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'goker-ui',
  homepage: REGISTRY_BASE,
  items: [
    {
      name: 'coss/f4-player',
      type: 'registry:component',
      title: cossItem.title,
      description: cossItem.description,
      url: `${REGISTRY_BASE}/r/coss/f4-player.json`,
    },
    {
      name: 'shadcn/f4-player',
      type: 'registry:component',
      title: shadcnItem.title,
      description: shadcnItem.description,
      url: `${REGISTRY_BASE}/r/shadcn/f4-player.json`,
    },
    {
      name: 'spectrum/f4-player',
      type: 'registry:component',
      title: spectrumItem.title,
      description: spectrumItem.description,
      url: `${REGISTRY_BASE}/r/spectrum/f4-player.json`,
    },
  ],
};

const outDirs = ['r', 'dist-demo/r'];
for (const base of outDirs) {
  mkdirSync(`${base}/coss`, { recursive: true });
  mkdirSync(`${base}/shadcn`, { recursive: true });
  mkdirSync(`${base}/spectrum`, { recursive: true });

  await Promise.all([
    Bun.write(`${base}/registry.json`, JSON.stringify(rootRegistry, null, 2) + '\n'),
    Bun.write(`${base}/coss/f4-player.json`, JSON.stringify(cossItem, null, 2) + '\n'),
    Bun.write(`${base}/shadcn/f4-player.json`, JSON.stringify(shadcnItem, null, 2) + '\n'),
    Bun.write(`${base}/spectrum/f4-player.json`, JSON.stringify(spectrumItem, null, 2) + '\n'),
  ]);
}

console.log('Generated static registry JSON files in r/ and dist-demo/r/.');
