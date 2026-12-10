// js/input.js
// Tracks active keyboard keys, edge-triggered key presses, and mobile touch buttons.

export const keys = new Set();
const justPressedSet = new Set();

const PREVENT_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS',
  'KeyJ', 'KeyF', 'KeyK', 'KeyL', 'KeyQ', 'KeyP', 'KeyR', 'KeyM', 'KeyB', 'KeyZ', 'KeyX', 'Enter'
]);

const KEY_TO_CODE = {
  a: 'KeyA',
  d: 'KeyD',
  w: 'KeyW',
  s: 'KeyS',
  k: 'KeyK',
  f: 'KeyF',
  j: 'KeyJ',
  q: 'KeyQ',
  l: 'KeyL',
  p: 'KeyP',
  r: 'KeyR',
  m: 'KeyM',
  b: 'KeyB',
  z: 'KeyZ',
  x: 'KeyX',
  ' ': 'Space',
  Spacebar: 'Space',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  Shift: 'ShiftLeft',
  Enter: 'Enter',
  Escape: 'Escape'
};

function resolveCode(e) {
  if (e.code && e.code !== 'Unidentified') return e.code;
  const k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return KEY_TO_CODE[k] || '';
}

window.addEventListener('keydown', (e) => {
  const code = resolveCode(e);
  if (!code) return;
  if (PREVENT_KEYS.has(code)) e.preventDefault();
  if (!keys.has(code)) {
    justPressedSet.add(code);
  }
  keys.add(code);
});

window.addEventListener('keyup', (e) => {
  const code = resolveCode(e);
  if (code) keys.delete(code);
  const k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (KEY_TO_CODE[k]) keys.delete(KEY_TO_CODE[k]);
});

window.addEventListener('blur', () => {
  keys.clear();
  justPressedSet.clear();
});

for (const button of document.querySelectorAll('[data-key]')) {
  const code = button.dataset.key;
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { button.setPointerCapture(e.pointerId); } catch {}
    if (!keys.has(code)) justPressedSet.add(code);
    keys.add(code);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(ev, () => keys.delete(code));
  }
}

export function isDown(...codes) {
  return codes.some((c) => keys.has(c));
}

export function wasJustPressed(...codes) {
  return codes.some((c) => justPressedSet.has(c));
}

export function endInputFrame() {
  justPressedSet.clear();
}
