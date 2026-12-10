// js/enemies.js
// Enemy factory, level spawner (ground patrols, platform guards, boss) and renderer.

import { body } from './engine/entities.js?v=5';
import { drawActor, drawGroundShadow } from './sprites.js?v=8';

export function makeEnemy(id, cfg) {
  return {
    id,
    ...body(cfg.x, cfg.feet, cfg.w, cfg.h),
    drawBodyH: cfg.drawBodyH,
    hp: cfg.hp,
    maxHp: cfg.hp,
    damage: cfg.damage,
    baseSpeed: cfg.speed,
    stompDamage: cfg.stompDamage ?? cfg.hp,
    scoreValue: cfg.score,
    isBoss: !!cfg.isBoss,
    name: cfg.name || 'Orc',
    patrolMin: cfg.patrolMin,
    patrolMax: cfg.patrolMax,
    face: -1,
    attackTimer: 0,
    attackCooldown: 0,
    didSwingHit: false,
    hurtTimer: 0,
    stunTimer: 0,
    slowTimer: 0,
    flashTimer: 0,
    corpseAlpha: 1
  };
}

/**
 * Spawns ground patrol enemies, one enemy per floating platform, and the level boss.
 * Uses level.enemy, level.enemySettings and level.boss.
 */
export function spawnEnemies(level) {
  const enemies = [];
  let nextEnemyId = 1;
  const eCfg = level.enemy;
  const es = level.enemySettings;
  const bossPfIdx = level.boss?.enabled ? (level.boss.platform ?? 1) : -1;

  // Ground patrol enemies
  const groundCount = es.groundEnemies ?? 2;
  for (let i = 0; i < groundCount; i++) {
    const gx = 660 + i * ((level.width - 960) / Math.max(1, groundCount));
    enemies.push(makeEnemy(nextEnemyId++, {
      x: gx,
      feet: level.groundY,
      w: eCfg.w,
      h: eCfg.h,
      drawBodyH: eCfg.drawBodyH,
      hp: eCfg.hp,
      damage: eCfg.damage,
      speed: es.groundSpeed || eCfg.speed,
      score: eCfg.score,
      isBoss: false,
      patrolMin: Math.max(340, gx - 420),
      patrolMax: Math.min(level.width - 280, gx + 420)
    }));
  }

  // Platform enemies
  level.platforms.forEach((pf, pIdx) => {
    if (pf.isGround || pf.noEnemy || pIdx === bossPfIdx || pf.w < 170) return;
    const count = es.enemiesPerPlatform ?? 1;
    for (let i = 0; i < count; i++) {
      const ex = pf.x + pf.w * 0.5;
      enemies.push(makeEnemy(nextEnemyId++, {
        x: ex,
        feet: pf.y,
        w: eCfg.w,
        h: eCfg.h,
        drawBodyH: eCfg.drawBodyH,
        hp: eCfg.hp,
        damage: eCfg.damage,
        speed: eCfg.speed,
        score: eCfg.score,
        isBoss: false,
        patrolMin: pf.x + es.edgePadding,
        patrolMax: pf.x + pf.w - es.edgePadding
      }));
    }
  });

  // Boss
  if (level.boss?.enabled && level.platforms[bossPfIdx]) {
    const bCfg = level.boss;
    const pf = level.platforms[bossPfIdx];
    const scale = bCfg.scale || 1.5;
    enemies.push(makeEnemy(nextEnemyId++, {
      x: pf.x + pf.w * 0.55,
      feet: pf.y,
      w: eCfg.w * scale,
      h: eCfg.h * scale,
      drawBodyH: eCfg.drawBodyH * scale,
      hp: bCfg.hp,
      damage: bCfg.damage,
      speed: bCfg.speed,
      stompDamage: bCfg.stompDamage ?? 2,
      score: bCfg.score,
      isBoss: true,
      name: bCfg.name,
      patrolMin: pf.x + 36,
      patrolMax: pf.x + pf.w - 36
    }));
  }

  return enemies;
}

export function drawEnemy(ctx, e, sprites, manifestCanvas) {
  if (e.alive) drawGroundShadow(ctx, e.x, e.feet, e.w * 0.95);

  const tintColor = e.slowTimer > 0 ? 'rgba(56, 189, 248, 0.35)' : null;
  const auraColor = e.isBoss && e.alive ? '#ef4444' : null;

  drawActor(ctx, sprites, e, e.drawBodyH, manifestCanvas, {
    loop: e.alive,
    alpha: e.alive ? 1 : 0.75,
    flashWhite: e.flashTimer > 0,
    tintColor,
    auraColor
  });

  // Small HP bar above damaged non-boss enemies
  if (e.alive && !e.isBoss && e.hp < e.maxHp) {
    const bw = 64;
    const bh = 7;
    const bx = e.x - bw / 2;
    const by = e.feet - e.h - 18;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = e.slowTimer > 0 ? '#38bdf8' : '#ef4444';
    ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), bh);
  }
}
