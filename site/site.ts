import '../src/index.js';
import type { F4PlayerElement, F4SkinName } from '../src/index.js';
import cossItem from '../r/coss/f4-player.json';
import shadcnItem from '../r/shadcn/f4-player.json';
import spectrumItem from '../r/spectrum/f4-player.json';

const SAMPLES: Record<string, { src: string; poster: string }> = {
  bluemoon: {
    src: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-720p.mp4',
    poster: 'https://cdn.plyr.io/static/demo/View_From_A_Blue_Moon_Trailer-HD.jpg',
  },
  oceans: {
    src: 'https://vjs.zencdn.net/v/oceans.mp4',
    poster: 'https://vjs.zencdn.net/v/oceans.png',
  },
  flower: {
    src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    poster: '',
  },
  bbb: {
    src: 'https://cdn.jsdelivr.net/gh/bower-media-samples/big-buck-bunny-1080p-60fps-30s@master/video.mp4',
    poster: 'https://peach.blender.org/wp-content/uploads/bbb-splash.png',
  },
};

const SOURCE_REGISTRY: Record<string, string> = {
  'use-f4-player': (cossItem.files[0]?.content ?? '').trim(),
  coss: (cossItem.files[1]?.content ?? '').trim(),
  shadcn: (shadcnItem.files[1]?.content ?? '').trim(),
  spectrum: (spectrumItem.files[1]?.content ?? '').trim(),
};

const ICON_SUN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const ICON_MOON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>';

// ── Theme (follows prefers-color-scheme unless manually toggled) ─────────────

const THEME_KEY = 'f4-site-theme';
const rootEl = document.documentElement;
const themeBtn = document.getElementById('theme-toggle') as HTMLButtonElement | null;

function getEffectiveTheme(): 'light' | 'dark' {
  const explicit = rootEl.dataset.theme;
  if (explicit === 'light' || explicit === 'dark') return explicit;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncThemeButton(): void {
  if (!themeBtn) return;
  const active = getEffectiveTheme();
  themeBtn.innerHTML = active === 'dark' ? ICON_SUN : ICON_MOON;
  themeBtn.setAttribute('aria-label', `Switch to ${active === 'dark' ? 'light' : 'dark'} theme`);
  themeBtn.setAttribute('title', `Switch to ${active === 'dark' ? 'light' : 'dark'} theme`);
}

const savedTheme = localStorage.getItem(THEME_KEY);
if (savedTheme === 'light' || savedTheme === 'dark') {
  rootEl.dataset.theme = savedTheme;
}
syncThemeButton();

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncThemeButton);

themeBtn?.addEventListener('click', () => {
  const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
  rootEl.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  syncThemeButton();
});

// ── Populate real source code blocks from generated registry JSON ────────────

for (const el of document.querySelectorAll<HTMLElement>('[data-source]')) {
  const key = el.dataset.source;
  if (key && SOURCE_REGISTRY[key]) {
    el.textContent = SOURCE_REGISTRY[key];
  }
}

// ── Preview Controls (4 Video Thumbnails + Stacked Theme Buttons) ────────────

const player = document.getElementById('preview-player') as F4PlayerElement | null;
const usageThemeEl = document.querySelector<HTMLElement>('[data-usage-theme]');

if (player) {
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-sample]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sample ?? 'bluemoon';
      const sample = SAMPLES[key];
      if (!sample) return;
      player.poster = sample.poster;
      player.src = sample.src;
      for (const b of document.querySelectorAll('[data-sample]')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
  }

  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-skin]')) {
    btn.addEventListener('click', () => {
      const skin = (btn.dataset.skin ?? 'modern') as F4SkinName;
      player.skin = skin;
      if (skin === 'classic-2011') {
        player.style.setProperty('--f4-radius', '0px');
      } else {
        player.style.removeProperty('--f4-radius');
      }
      if (usageThemeEl) {
        usageThemeEl.textContent = `theme="${skin}"`;
      }
      for (const b of document.querySelectorAll('[data-skin]')) {
        b.classList.toggle('is-active', b === btn);
      }
    });
  }
}

// ── Code Tabs & Copy Button ──────────────────────────────────────────────────

for (const panel of document.querySelectorAll<HTMLElement>('[data-code-panel]')) {
  const tabs = Array.from(panel.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const bodies = Array.from(panel.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
  const copyBtn = panel.querySelector<HTMLButtonElement>('[data-copy]');

  const activate = (targetId: string) => {
    for (const tab of tabs) {
      tab.setAttribute('aria-selected', String(tab.dataset.tab === targetId));
    }
    for (const body of bodies) {
      body.hidden = body.dataset.panel !== targetId;
    }
  };

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      if (tab.dataset.tab) activate(tab.dataset.tab);
    });
  }

  copyBtn?.addEventListener('click', async () => {
    const visible = bodies.find((b) => !b.hidden);
    const text = visible?.textContent?.trim() ?? '';
    if (!text) return;
    await navigator.clipboard.writeText(text);
    const prev = copyBtn.textContent;
    copyBtn.textContent = 'Copied';
    setTimeout(() => {
      copyBtn.textContent = prev ?? 'Copy';
    }, 1400);
  });
}

// ── Mouse-Tracking goker Logo (ported from next.goker.dev) ───────────────────

const ROTATION_OFFSET = 40;
const MAX_PUPIL_OFFSET = 20;

const pupilL = document.querySelector<SVGCircleElement>('[data-pupil="left"]');
const pupilR = document.querySelector<SVGCircleElement>('[data-pupil="right"]');

if (pupilL && pupilR && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let pointerX = 0;
  let pointerY = 0;
  let rafPending = false;

  const updatePupil = (pupil: SVGCircleElement) => {
    const rect = pupil.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = pointerX - cx;
    const dy = pointerY - cy;
    const dist = Math.hypot(dx, dy);
    const normalized = Math.min(dist / 1600, 1);
    const scale = Math.min(Math.max(0.75 + (1 - normalized) * 0.75, 0.75), 1.5);
    const offset = Math.min(dist, MAX_PUPIL_OFFSET);
    const angle = Math.atan2(dy, dx);
    const rot = angle * (180 / Math.PI) - ROTATION_OFFSET;
    const tx = offset * Math.cos(angle);
    const ty = offset * Math.sin(angle);

    pupil.style.transformOrigin = 'center';
    pupil.style.transformBox = 'fill-box';
    pupil.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${scale})`;
  };

  const flush = () => {
    updatePupil(pupilL);
    updatePupil(pupilR);
    rafPending = false;
  };

  const onPointer = (e: MouseEvent | TouchEvent) => {
    if ('touches' in e && e.touches[0]) {
      pointerX = e.touches[0].clientX;
      pointerY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      pointerX = e.clientX;
      pointerY = e.clientY;
    }
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(flush);
    }
  };

  document.addEventListener('mousemove', onPointer, { passive: true });
  document.addEventListener('touchmove', onPointer, { passive: true });
}
