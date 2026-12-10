// js/effects.js
// Visual effects: ambient theme particles, sword slash arcs, hit impacts, sparks and floating text.

const VIEW_W = 1920;

export function createAmbientParticles(level) {
  const ambientParticles = [];
  const count = Math.round(28 * (level.width / VIEW_W));
  for (let i = 0; i < count; i++) {
    const isPetal = level.theme === 'sakura';
    const isEmber = level.theme === 'dungeon' || level.theme === 'volcano';
    ambientParticles.push({
      x: Math.random() * level.width,
      y: Math.random() * level.height,
      r: 2 + Math.random() * 3.5,
      speedY: isEmber ? -(18 + Math.random() * 28) : isPetal ? (18 + Math.random() * 24) : (Math.random() - 0.5) * 18,
      speedX: isPetal ? (16 + Math.random() * 22) : (Math.random() - 0.5) * 22,
      phase: Math.random() * Math.PI * 2,
      alt: i % 2 === 0,
      depth: i % 3 === 0 ? 0.55 : 1.0
    });
  }
  return ambientParticles;
}

export function updateAmbientParticles(ambientParticles, dt, level, elapsed) {
  for (const ap of ambientParticles) {
    ap.x += (ap.speedX + Math.sin(elapsed * 1.4 + ap.phase) * 10) * dt;
    ap.y += ap.speedY * dt;
    if (ap.x < -10) ap.x = level.width + 10;
    if (ap.x > level.width + 10) ap.x = -10;
    if (ap.y < -10) ap.y = level.height + 10;
    if (ap.y > level.height + 10) ap.y = -10;
  }
}

export function drawAmbientParticles(ctx, ambientParticles, level, cameraX, elapsed) {
  const colors = {
    forest: ['#a78bfa', '#22d3ee'],
    cave: ['#38bdf8', '#c084fc'],
    dungeon: ['#f59e0b', '#fb7185'],
    volcano: ['#f97316', '#fde047'],
    sakura: ['#f9a8d4', '#fde68a'],
    sky: ['#fde047', '#f472b6']
  };
  const pal = colors[level.theme] || colors.forest;
  const viewW = ctx.canvas?.width || VIEW_W;
  ctx.save();
  for (const ap of ambientParticles) {
    const drawX = ap.x + cameraX * (1 - (ap.depth ?? 1));
    if (drawX < cameraX - 24 || drawX > cameraX + viewW + 24) continue;
    const pulse = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 2.5 + ap.phase));
    ctx.globalAlpha = pulse;
    ctx.fillStyle = ap.alt ? pal[0] : pal[1];
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    if (level.theme === 'sakura') {
      ctx.ellipse(drawX, ap.y, ap.r * 1.45, ap.r * 0.72, Math.sin(elapsed * 2 + ap.phase) * 0.9, 0, Math.PI * 2);
    } else {
      ctx.arc(drawX, ap.y, ap.r, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

export function drawSlashArcs(ctx, slashArcs) {
  for (const sa of slashArcs) {
    const k = sa.age / sa.dur;
    ctx.save();
    ctx.translate(sa.x, sa.y);
    if (sa.face < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = 1 - k;
    ctx.lineCap = 'round';
    ctx.shadowColor = sa.color;
    ctx.shadowBlur = 16;

    // Outer twin-blade crescent
    ctx.strokeStyle = sa.color;
    ctx.lineWidth = 10 * (1 - k) + 2;
    ctx.beginPath();
    ctx.arc(0, 0, 52 + k * 18, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();

    // Inner bright core crescent
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(4, 0, 44 + k * 14, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawImpacts(ctx, impacts) {
  for (const fx of impacts) {
    const k = fx.age / fx.dur;
    const sc = fx.scale || 1;
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = fx.ringColor;
    ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, (14 + 44 * k) * sc, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fx.sparkColor;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r0 = (16 + 30 * k) * sc;
      const r1 = r0 + 16 * (1 - k) * sc;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const alpha = Math.max(0, 1 - pt.age / pt.dur);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawFloatingTexts(ctx, floatingTexts) {
  ctx.save();
  ctx.font = 'bold 20px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.max(0, 1 - ft.age / ft.dur);
    ctx.fillStyle = '#000';
    ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
