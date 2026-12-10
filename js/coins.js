// js/coins.js
// Coin spawning and rendering. Collecting ALL coins unlocks the Exit Gate.

/**
 * Places coins on the ground and on every floating platform.
 * Uses level.coinSettings: groundCoins, coinsPerPlatform, heightAbovePlatform, coinValue.
 */
export function spawnCoins(level) {
  const coins = [];
  const cs = level.coinSettings;
  for (const pf of level.platforms) {
    if (pf.isGround) {
      const count = cs.groundCoins || 4;
      const step = (level.width - 360) / Math.max(1, count);
      for (let i = 0; i < count; i++) {
        coins.push({
          x: 240 + i * step + step * 0.4,
          y: pf.y - cs.heightAbovePlatform,
          r: 18,
          value: cs.coinValue,
          taken: false,
          phase: i * 0.9
        });
      }
    } else {
      const count = cs.coinsPerPlatform || 2;
      for (let i = 0; i < count; i++) {
        const cx = pf.x + ((i + 1) / (count + 1)) * pf.w;
        coins.push({
          x: cx,
          y: pf.y - cs.heightAbovePlatform,
          r: 18,
          value: cs.coinValue,
          taken: false,
          phase: cx * 0.01
        });
      }
    }
  }
  return coins;
}

export function drawCoins(ctx, coins, elapsed) {
  for (const c of coins) {
    if (c.taken) continue;
    const bob = Math.sin(elapsed * 4 + c.phase) * 5;
    const squeeze = 0.55 + 0.45 * Math.abs(Math.cos(elapsed * 3.5 + c.phase));
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.scale(squeeze, 1);

    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-4, -5, c.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
