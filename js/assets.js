// js/assets.js
// Loads assets/processed/manifest.json, preloads sprites/backgrounds/projectiles,
// and exposes buildFrames() for per-level asset descriptors.

const BASE_PATH = 'assets/processed/';
const ASSET_VER = Date.now();

export function buildFrames(folder, counts) {
  const out = {};
  for (const [anim, count] of Object.entries(counts || {})) {
    out[anim] = Array.from({ length: count }, (_, i) =>
      `${BASE_PATH}${folder}/${anim}_${String(i + 1).padStart(2, '0')}.png`
    );
  }
  return out;
}

export function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn('Failed to load image:', src);
      resolve(null);
    };
    img.src = src;
  });
}

async function loadAnimSet(charName, animCounts) {
  const out = {};
  const entries = Object.entries(animCounts);
  await Promise.all(
    entries.map(async ([anim, count]) => {
      const urls = Array.from({ length: count }, (_, i) =>
        `${BASE_PATH}${charName}/${anim}_${String(i + 1).padStart(2, '0')}.png?v=${ASSET_VER}`
      );
      const imgs = await Promise.all(urls.map(loadImage));
      out[anim] = imgs.filter(Boolean);
    })
  );
  return out;
}

export async function loadAllAssets() {
  const res = await fetch(`${BASE_PATH}manifest.json?v=${ASSET_VER}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load manifest.json (HTTP ${res.status})`);
  const manifest = await res.json();

  const heroEntries = manifest.heroes
    ? Object.entries(manifest.heroes)
    : [['nyx', { base: 'hero', anims: manifest.hero }]];

  const [heroesMap, orc, projectiles, potions, backgrounds] = await Promise.all([
    (async () => {
      const map = {};
      await Promise.all(
        heroEntries.map(async ([k, spec]) => {
          map[k] = await loadAnimSet(spec.base, spec.anims);
        })
      );
      return map;
    })(),
    loadAnimSet('orc', manifest.orc),
    (async () => {
      const map = {};
      for (const [k, rel] of Object.entries(manifest.projectiles)) {
        map[k] = await loadImage(`${BASE_PATH}${rel}?v=${ASSET_VER}`);
      }
      return map;
    })(),
    (async () => {
      const map = {};
      for (const [k, rel] of Object.entries(manifest.potions)) {
        map[k] = await loadImage(`${BASE_PATH}${rel}?v=${ASSET_VER}`);
      }
      return map;
    })(),
    (async () => {
      const map = {};
      for (const [k, rel] of Object.entries(manifest.backgrounds)) {
        map[k] = await loadImage(`${BASE_PATH}${rel}?v=${ASSET_VER}`);
      }
      return map;
    })()
  ]);

  return {
    canvas: manifest.canvas,
    heroes: heroesMap,
    hero: heroesMap.nyx || Object.values(heroesMap)[0],
    orc,
    projectiles,
    potions,
    backgrounds
  };
}
