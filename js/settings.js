// js/settings.js
// Loads root settings.json with safe defaults (tolerates optional comments).

const DEFAULTS = {
  hero: 'kael',
  startSpell: 'auto',
  music: true,
  sound: true
};

export async function loadSettings() {
  try {
    const res = await fetch(`settings.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return { ...DEFAULTS };
    const raw = await res.text();
    const cleaned = raw
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    const parsed = JSON.parse(cleaned);
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}
