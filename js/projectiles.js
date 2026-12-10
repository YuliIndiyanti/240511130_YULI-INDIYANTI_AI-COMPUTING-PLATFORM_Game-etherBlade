// js/projectiles.js
// Spell registry (one file per spell in js/projectiles/), projectile factory and renderer.

import arcane from './projectiles/arcane.js?v=1';
import ice from './projectiles/ice.js?v=1';
import dagger from './projectiles/dagger.js?v=1';

export const SPELLS = { arcane, ice, dagger };
export const SPELL_ORDER = ['arcane', 'ice', 'dagger'];

/**
 * Builds a projectile object fired by the player.
 * @param sp spell config (js/projectiles/*.js)
 */
export function createProjectile(sp, player, dmg, slowDur) {
  return {
    type: sp.key,
    x: player.x + player.face * 44,
    y: player.feet - player.h * 0.54,
    dir: player.face,
    speed: sp.speed,
    damage: dmg,
    slowDuration: slowDur,
    traveled: 0,
    maxRange: sp.range,
    size: sp.size,
    color: sp.color,
    ringColor: sp.ringColor,
    sparkColor: sp.sparkColor,
    dead: false
  };
}

export function drawProjectiles(ctx, projectiles, images) {
  for (const p of projectiles) {
    const img = images[p.type];
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.dir < 0) ctx.scale(-1, 1);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 14;
    if (img) {
      const ratio = img.width / Math.max(1, img.height);
      const h = p.size * 0.65;
      const w = h * ratio;
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
