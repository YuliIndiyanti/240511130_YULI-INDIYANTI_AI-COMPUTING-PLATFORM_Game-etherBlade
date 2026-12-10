// js/engine/entities.js
// Reusable actor body and hitbox overlap check.

export function body(x, feet, w = 64, h = 128) {
  return {
    x,
    feet,
    w,
    h,
    vx: 0,
    vy: 0,
    grounded: false,
    face: 1,
    anim: 'idle',
    animTime: 0,
    alive: true
  };
}

export function overlap(a, b) {
  return (
    Math.abs(a.x - b.x) < (a.w + b.w) * 0.42 &&
    a.feet - a.h < b.feet - 12 &&
    a.feet - 12 > b.feet - b.h
  );
}
