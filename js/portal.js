// js/portal.js
// Monumental Exit Gate: locked with chains until all coins are collected, then opens a glowing vortex.

export function drawExitPortal(ctx, ex, { theme, elapsed, coinsCollected, totalCoins, isFinal }) {
  const cx = ex.x + ex.w / 2;
  const bottom = ex.y + ex.h;
  const unlocked = totalCoins === 0 || coinsCollected >= totalCoins;
  const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3.4);
  const archR = ex.w * 0.48;
  const archCy = ex.y + archR + 12;

  const palettes = {
    forest: {
      aura1: `rgba(45, 212, 191, ${0.46 * pulse})`,
      aura2: `rgba(250, 204, 21, ${0.26 * pulse})`,
      stoneDark: '#16202c',
      stoneMid: '#2a3c4e',
      stoneRim: '#5eead4',
      runeDot: '#5eead4',
      vortexCore: '#ecfeff',
      vortexMid: '#14b8a6',
      vortexDeep: '#0f172a',
      ring: 'rgba(153, 246, 228, 0.75)',
      ringAlt: 'rgba(253, 224, 71, 0.6)',
      spark: '#fef08a',
      plaqueBg: 'rgba(10, 18, 28, 0.94)',
      plaqueBorder: '#2dd4bf',
      plaqueText: '#fef9c3'
    },
    cave: {
      aura1: `rgba(56, 189, 248, ${0.48 * pulse})`,
      aura2: `rgba(168, 85, 247, ${0.30 * pulse})`,
      stoneDark: '#151232',
      stoneMid: '#2a2458',
      stoneRim: '#38bdf8',
      runeDot: '#7dd3fc',
      vortexCore: '#f0f9ff',
      vortexMid: '#38bdf8',
      vortexDeep: '#312e81',
      ring: 'rgba(186, 230, 253, 0.8)',
      ringAlt: 'rgba(192, 132, 252, 0.65)',
      spark: '#e0f2fe',
      plaqueBg: 'rgba(12, 11, 34, 0.94)',
      plaqueBorder: '#38bdf8',
      plaqueText: '#e0f2fe'
    },
    dungeon: {
      aura1: `rgba(245, 158, 11, ${0.42 * pulse})`,
      aura2: `rgba(168, 85, 247, ${0.32 * pulse})`,
      stoneDark: '#1a1226',
      stoneMid: '#34244a',
      stoneRim: '#f59e0b',
      runeDot: '#fbbf24',
      vortexCore: '#fef3c7',
      vortexMid: '#9333ea',
      vortexDeep: '#1e1036',
      ring: 'rgba(253, 224, 71, 0.75)',
      ringAlt: 'rgba(192, 132, 252, 0.62)',
      spark: '#fde68a',
      plaqueBg: 'rgba(18, 11, 28, 0.94)',
      plaqueBorder: '#f59e0b',
      plaqueText: '#fef3c7'
    },
    volcano: {
      aura1: `rgba(249, 115, 22, ${0.48 * pulse})`,
      aura2: `rgba(250, 204, 21, ${0.30 * pulse})`,
      stoneDark: '#1e100b',
      stoneMid: '#3d1e12',
      stoneRim: '#f97316',
      runeDot: '#facc15',
      vortexCore: '#fef9c3',
      vortexMid: '#ea580c',
      vortexDeep: '#450a0a',
      ring: 'rgba(253, 224, 71, 0.82)',
      ringAlt: 'rgba(251, 146, 60, 0.7)',
      spark: '#fef08a',
      plaqueBg: 'rgba(24, 10, 8, 0.94)',
      plaqueBorder: '#f97316',
      plaqueText: '#fef3c7'
    },
    sakura: {
      aura1: `rgba(244, 114, 182, ${0.48 * pulse})`,
      aura2: `rgba(253, 224, 71, ${0.30 * pulse})`,
      stoneDark: '#231325',
      stoneMid: '#472546',
      stoneRim: '#f472b6',
      runeDot: '#fde047',
      vortexCore: '#fff1f2',
      vortexMid: '#ec4899',
      vortexDeep: '#3b0764',
      ring: 'rgba(251, 207, 232, 0.85)',
      ringAlt: 'rgba(253, 224, 71, 0.72)',
      spark: '#fbcfe8',
      plaqueBg: 'rgba(24, 11, 26, 0.94)',
      plaqueBorder: '#f472b6',
      plaqueText: '#ffe4e6'
    },
    sky: {
      aura1: `rgba(253, 224, 71, ${0.48 * pulse})`,
      aura2: `rgba(244, 114, 182, ${0.30 * pulse})`,
      stoneDark: '#1c1836',
      stoneMid: '#382f64',
      stoneRim: '#fde047',
      runeDot: '#f9a8d4',
      vortexCore: '#fffbeb',
      vortexMid: '#eab308',
      vortexDeep: '#312e81',
      ring: 'rgba(254, 249, 195, 0.85)',
      ringAlt: 'rgba(244, 114, 182, 0.7)',
      spark: '#fef9c3',
      plaqueBg: 'rgba(18, 15, 36, 0.94)',
      plaqueBorder: '#fde047',
      plaqueText: '#fffbeb'
    }
  };
  const p = palettes[theme] || palettes.forest;

  ctx.save();

  // 1. Soft ground shadow & outer arcane glow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(cx, bottom + 4, ex.w * 0.76, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (unlocked) {
    const aura = ctx.createRadialGradient(cx, bottom - ex.h * 0.45, 16, cx, bottom - ex.h * 0.45, ex.h * 0.98);
    aura.addColorStop(0, p.aura1);
    aura.addColorStop(0.5, p.aura2);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(ex.x - ex.w * 0.9, ex.y - ex.h * 0.35, ex.w * 2.8, ex.h * 1.65);
  }

  // 2. Monumental Outer Stone Arch Frame
  ctx.beginPath();
  ctx.moveTo(ex.x - 10, bottom - 12);
  ctx.lineTo(ex.x - 10, archCy);
  ctx.arc(cx, archCy, archR + 12, Math.PI, 0);
  ctx.lineTo(ex.x + ex.w + 10, bottom - 12);
  ctx.closePath();
  const stoneGrad = ctx.createLinearGradient(ex.x, ex.y, ex.x + ex.w, bottom);
  stoneGrad.addColorStop(0, p.stoneMid);
  stoneGrad.addColorStop(0.5, p.stoneDark);
  stoneGrad.addColorStop(1, '#090b12');
  ctx.fillStyle = stoneGrad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = unlocked ? p.stoneRim : 'rgba(148, 163, 184, 0.45)';
  ctx.stroke();

  // Beveled stone block seams along arch curve
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 7; i++) {
    const a = Math.PI + (Math.PI * i) / 8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (archR - 10), archCy + Math.sin(a) * (archR - 10));
    ctx.lineTo(cx + Math.cos(a) * (archR + 12), archCy + Math.sin(a) * (archR + 12));
    ctx.stroke();
  }

  // Sculpted Fluted Side Columns + Capitals + Glowing Runes
  const colW = 24;
  const pillars = [ex.x - 12, ex.x + ex.w - colW + 12];
  for (const px of pillars) {
    const pGrad = ctx.createLinearGradient(px, archCy, px + colW, archCy);
    pGrad.addColorStop(0, '#0b0e18');
    pGrad.addColorStop(0.45, p.stoneMid);
    pGrad.addColorStop(1, '#0e1320');
    ctx.fillStyle = pGrad;
    ctx.fillRect(px, archCy - 4, colW, bottom - archCy - 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, archCy - 4, colW, bottom - archCy - 10);

    // Capital crown block
    ctx.fillStyle = p.stoneMid;
    ctx.fillRect(px - 3, archCy - 10, colW + 6, 10);
  }

  // Carved 2-Tier Stone Pedestal Steps
  ctx.fillStyle = p.stoneDark;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(ex.x - 18, bottom - 20, ex.w + 36, 11, 3);
  ctx.roundRect(ex.x - 26, bottom - 10, ex.w + 52, 11, 3);
  ctx.fill();
  ctx.stroke();

  // Flanking Glowing Lantern Braziers
  const lanternXs = [ex.x - 14, ex.x + ex.w + 14];
  const lanternY = bottom - 68;
  for (let i = 0; i < lanternXs.length; i++) {
    const lx = lanternXs[i];
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lx - 4, lanternY + 6, 8, 46);
    ctx.beginPath();
    ctx.moveTo(lx - 11, lanternY);
    ctx.lineTo(lx + 11, lanternY);
    ctx.lineTo(lx + 7, lanternY + 9);
    ctx.lineTo(lx - 7, lanternY + 9);
    ctx.closePath();
    ctx.fillStyle = '#334155';
    ctx.fill();

    // Animated brazier flame
    const fH = (unlocked ? 18 : 11) + Math.sin(elapsed * 9 + i * 2) * 3;
    ctx.save();
    ctx.fillStyle = unlocked ? p.spark : '#f59e0b';
    ctx.shadowColor = unlocked ? p.runeDot : '#d97706';
    ctx.shadowBlur = unlocked ? 16 : 8;
    ctx.beginPath();
    ctx.moveTo(lx - 7, lanternY);
    ctx.quadraticCurveTo(lx, lanternY - fH, lx + 7, lanternY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Central Keystone Diamond Crest
  const ksY = archCy - archR - 4;
  ctx.save();
  ctx.fillStyle = p.stoneDark;
  ctx.strokeStyle = unlocked ? '#fde047' : '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, ksY - 12);
  ctx.lineTo(cx + 14, ksY + 2);
  ctx.lineTo(cx, ksY + 16);
  ctx.lineTo(cx - 14, ksY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = unlocked ? p.runeDot : '#475569';
  if (unlocked) {
    ctx.shadowColor = p.runeDot;
    ctx.shadowBlur = 12;
  }
  ctx.beginPath();
  ctx.arc(cx, ksY + 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Inner Arched Portal Aperture
  const inset = 14;
  const innerR = archR - inset + 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - innerR, bottom - 20);
  ctx.lineTo(cx - innerR, archCy);
  ctx.arc(cx, archCy, innerR, Math.PI, 0);
  ctx.lineTo(cx + innerR, bottom - 20);
  ctx.closePath();
  ctx.clip();

  if (unlocked) {
    // Active Volumetric Dimensional Portal
    const vCx = cx;
    const vCy = bottom - ex.h * 0.44;
    const innerGrad = ctx.createRadialGradient(vCx, vCy, 6, vCx, vCy, ex.h * 0.62);
    innerGrad.addColorStop(0, p.vortexCore);
    innerGrad.addColorStop(0.35, p.vortexMid);
    innerGrad.addColorStop(0.82, p.vortexDeep);
    innerGrad.addColorStop(1, '#06050e');
    ctx.globalAlpha = 0.94 * pulse;
    ctx.fillStyle = innerGrad;
    ctx.fillRect(cx - innerR, ex.y, innerR * 2, ex.h);

    // Ornate Rotating Geometric Sacred Rune Star (replaces dashed loops)
    ctx.save();
    ctx.translate(vCx, vCy);
    ctx.rotate(elapsed * 0.85);
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = 2;
    const rOut = innerR - 10;
    for (let sq = 0; sq < 2; sq++) {
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-rOut * 0.64, -rOut * 0.64, rOut * 1.28, rOut * 1.28);
    }
    ctx.rotate(-elapsed * 1.9);
    ctx.strokeStyle = p.ringAlt;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, rOut * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Rising Spirit Embers
    ctx.fillStyle = p.spark;
    ctx.shadowColor = p.spark;
    ctx.shadowBlur = 10;
    for (let i = 0; i < 8; i++) {
      const sy = bottom - 22 - ((elapsed * 58 + i * 28) % (ex.h - 32));
      const sx = cx + Math.sin(elapsed * 2.6 + i * 1.3) * (innerR - 14);
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Locked Dormant Dark Barrier + Forged Crossed Chains + Padlock
    const sealGrad = ctx.createLinearGradient(cx, archCy - innerR, cx, bottom);
    sealGrad.addColorStop(0, '#0c101d');
    sealGrad.addColorStop(0.55, '#171c30');
    sealGrad.addColorStop(1, '#080a12');
    ctx.fillStyle = sealGrad;
    ctx.fillRect(cx - innerR, ex.y, innerR * 2, ex.h);

    // Recessed Gothic Door Panel Ribs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    for (let rx = -1; rx <= 1; rx += 2) {
      ctx.beginPath();
      ctx.moveTo(cx + rx * innerR * 0.42, archCy - 10);
      ctx.lineTo(cx + rx * innerR * 0.42, bottom - 20);
      ctx.stroke();
    }

    // Crossed Forged Iron Chains
    const drawChain = (x0, y0, x1, y1) => {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawChain(cx - innerR, archCy + 12, cx + innerR, bottom - 34);
    drawChain(cx + innerR, archCy + 12, cx - innerR, bottom - 34);

    // Central Golden Coin Padlock Emblem
    const lockY = (archCy + 12 + bottom - 34) / 2;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, lockY - 10, 10, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 14, lockY - 10, 28, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, lockY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  // 4. Crisp High-Contrast Carved Stone Header Plaque
  const signText = !unlocked
    ? `🔒 ${coinsCollected}/${totalCoins} COINS`
    : (!isFinal ? 'NEXT LEVEL ✦' : 'VICTORY GATE ✦');
  const signY = ex.y < 170 ? bottom + 22 : ex.y - 24;
  ctx.save();
  ctx.font = '800 13px Cinzel, Georgia, serif';
  const tw = ctx.measureText(signText).width + 28;
  ctx.fillStyle = p.plaqueBg;
  ctx.strokeStyle = unlocked ? p.plaqueBorder : '#f59e0b';
  ctx.lineWidth = 1.8;
  ctx.shadowColor = unlocked ? p.plaqueBorder : 'rgba(245, 158, 11, 0.45)';
  ctx.shadowBlur = unlocked ? 12 : 6;
  ctx.beginPath();
  ctx.roundRect(cx - tw / 2, signY - 14, tw, 27, 7);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = unlocked ? p.plaqueText : '#fde68a';
  ctx.fillText(signText, cx, signY);
  ctx.restore();
}
