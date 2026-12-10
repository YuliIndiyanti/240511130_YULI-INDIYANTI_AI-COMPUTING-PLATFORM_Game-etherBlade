// js/terrain.js
// Side-scrolling background, optional styled platforms and climbable ladders.

const VIEW_W = 1920;
const VIEW_H = 1080;

export function drawScrollingBackground(ctx, bg, level, cameraX) {
  const viewW = ctx.canvas?.width || VIEW_W;
  if (!bg) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cameraX, 0, viewW, VIEW_H);
    return;
  }

  const natW = bg.naturalWidth || bg.width || VIEW_W;
  const natH = bg.naturalHeight || bg.height || VIEW_H;
  if (natW / Math.max(1, natH) > 2.2 || level.panoramicBg) {
    ctx.drawImage(bg, 0, 0, level.width, VIEW_H);
    return;
  }

  const tileCount = Math.max(1, Math.ceil(level.width / VIEW_W));
  for (let i = 0; i < tileCount; i++) {
    const tx = i * VIEW_W;
    if (tx + VIEW_W < cameraX - 40 || tx > cameraX + viewW + 40) continue;
    if (i % 2 === 1) {
      ctx.save();
      ctx.translate(tx + VIEW_W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(bg, -1, 0, VIEW_W + 2, VIEW_H);
      ctx.restore();
    } else {
      ctx.drawImage(bg, tx, 0, VIEW_W + 1, VIEW_H);
    }
  }
}

export function drawStyledPlatform(ctx, pf, theme) {
  const { x, y, w } = pf;
  const h = 30;

  const palettes = {
    forest:  { top: '#3c5548', mid: '#1f2b36', deep: '#0e141c', edge: '#2dd4bf', crystal: '#a855f7' },
    cave:    { top: '#4b3773', mid: '#221840', deep: '#0e0920', edge: '#38bdf8', crystal: '#a855f7' },
    dungeon: { top: '#42325d', mid: '#211834', deep: '#0d0918', edge: '#c084fc', crystal: '#818cf8' },
    volcano: { top: '#4a2518', mid: '#26120c', deep: '#120705', edge: '#f97316', crystal: '#facc15' },
    sakura:  { top: '#5a3852', mid: '#2d1c30', deep: '#170d1b', edge: '#f472b6', crystal: '#fde047' },
    sky:     { top: '#53456e', mid: '#272042', deep: '#130f26', edge: '#fde047', crystal: '#f472b6' }
  };
  const pal = palettes[theme] || palettes.cave;

  ctx.save();
  // Soft ambient under-glow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 18, w * 0.42, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jagged faceted obsidian underside matching 3D floating rocks
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h - 4);
  ctx.lineTo(x + w * 0.22, y + h + 28);
  ctx.lineTo(x + w * 0.36, y + h + 14);
  ctx.lineTo(x + w * 0.52, y + h + 38);
  ctx.lineTo(x + w * 0.68, y + h + 16);
  ctx.lineTo(x + w * 0.84, y + h + 26);
  ctx.lineTo(x + w - 8, y + h - 4);
  ctx.closePath();
  const rockGrad = ctx.createLinearGradient(x, y, x, y + h + 38);
  rockGrad.addColorStop(0, pal.mid);
  rockGrad.addColorStop(1, pal.deep);
  ctx.fillStyle = rockGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Glowing crystal spikes tucked underneath
  ctx.fillStyle = pal.crystal;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.28, y + h + 8);
  ctx.lineTo(x + w * 0.33, y + h + 30);
  ctx.lineTo(x + w * 0.38, y + h + 10);
  ctx.moveTo(x + w * 0.64, y + h + 6);
  ctx.lineTo(x + w * 0.70, y + h + 28);
  ctx.lineTo(x + w * 0.75, y + h + 8);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Flat walkable top stone slab
  const slabGrad = ctx.createLinearGradient(x, y, x, y + h);
  slabGrad.addColorStop(0, pal.top);
  slabGrad.addColorStop(0.45, pal.mid);
  slabGrad.addColorStop(1, pal.deep);
  ctx.fillStyle = slabGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();

  // Faceted stone cracks
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.lineWidth = 2;
  for (let sx = x + 48; sx < x + w - 24; sx += 56) {
    ctx.beginPath();
    ctx.moveTo(sx, y + 3);
    ctx.lineTo(sx - 6, y + h - 3);
    ctx.stroke();
  }

  // Luminous top edge rim
  ctx.strokeStyle = pal.edge;
  ctx.shadowColor = pal.edge;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 2);
  ctx.lineTo(x + w - 6, y + 2);
  ctx.stroke();
  ctx.restore();
}

export function drawLadder(ctx, lad, theme) {
  const { x, y, w, h } = lad;
  ctx.save();

  // Drop shadow behind ladder
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 11, y + 4);
  ctx.lineTo(x + 11, y + h);
  ctx.moveTo(x + w - 5, y + 4);
  ctx.lineTo(x + w - 5, y + h);
  ctx.stroke();

  const isSky = theme === 'sky';
  // Rungs (dark wrought iron or celestial forged gold)
  for (let ry = y + 26; ry < y + h - 10; ry += 34) {
    ctx.strokeStyle = isSky ? '#451a03' : '#1e1b2e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 8, ry + 2);
    ctx.lineTo(x + w - 8, ry + 2);
    ctx.stroke();

    ctx.strokeStyle = isSky ? '#fef08a' : '#7c7896';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + 9, ry);
    ctx.lineTo(x + w - 9, ry);
    ctx.stroke();

    ctx.fillStyle = isSky ? '#fde047' : '#c4b5fd';
    ctx.beginPath();
    ctx.arc(x + 9, ry, 2, 0, Math.PI * 2);
    ctx.arc(x + w - 9, ry, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Obsidian-iron or forged celestial gold side rails
  const railGrad = ctx.createLinearGradient(x, y, x + w, y);
  if (isSky) {
    railGrad.addColorStop(0, '#b45309');
    railGrad.addColorStop(0.5, '#fde047');
    railGrad.addColorStop(1, '#d97706');
  } else {
    railGrad.addColorStop(0, '#475569');
    railGrad.addColorStop(0.5, '#94a3b8');
    railGrad.addColorStop(1, '#334155');
  }
  ctx.strokeStyle = railGrad;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(x + 8, y);
  ctx.lineTo(x + 8, y + h);
  ctx.moveTo(x + w - 8, y);
  ctx.lineTo(x + w - 8, y + h);
  ctx.stroke();

  // Glowing top anchor brackets so players clearly spot climbable ladders
  ctx.fillStyle = isSky ? '#fde047' : '#c084fc';
  ctx.shadowColor = isSky ? '#f59e0b' : '#a855f7';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(x + 8, y + 4, 4, 0, Math.PI * 2);
  ctx.arc(x + w - 8, y + 4, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
