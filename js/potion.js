// js/potion.js
// Health potion placement and rendering (+1 heart / +1 max HP).

/**
 * Places the health potion on level.potion.platform (defaults to the boss platform).
 */
export function spawnPotion(level) {
  // Health Potion on boss platform (or highest platform)
  let potion = null;
  const bossPfIdx = level.boss?.enabled ? (level.boss.platform ?? 1) : -1;
  if (level.potion?.enabled) {
    const pf = level.platforms[level.potion.platform ?? bossPfIdx] || level.platforms[1];
    if (pf) {
      potion = {
        x: pf.x + pf.w * 0.14,
        feet: pf.y,
        size: level.potion.size || 52,
        hearts: level.potion.hearts || 1,
        raiseMax: level.potion.raiseMax !== false,
        taken: false
      };
    }
  }
  return potion;
}

export function drawPotion(ctx, potion, img, elapsed) {
  if (!potion || potion.taken) return;
  const bob = Math.sin(elapsed * 3.2) * 5;
  const s = potion.size;
  ctx.save();
  ctx.translate(potion.x, potion.feet - s * 0.55 + bob);
  ctx.shadowColor = '#fb7185';
  ctx.shadowBlur = 16;
  if (img) {
    ctx.drawImage(img, -s / 2, -s * 0.62, s, s * 1.25);
  }
  ctx.restore();
}
