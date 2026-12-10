// js/sprites.js
// Sprite animation rendering, ground shadow helper, and asset re-exports.

export { loadImage, loadAllAssets, buildFrames } from './assets.js?v=1';

export const ANIMATION_FPS = {
  idle: 5,
  walk: 10,
  run: 14,
  climb: 8,
  jump: 8,
  fall: 8,
  sword: 14,
  defend: 10,
  cast: 12,
  throw: 14,
  ice: 12,
  hurt: 12,
  die: 9,
  attack: 11
};

let scratchCanvas = null;
let scratchCtx = null;

function getScratch(w, h) {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d');
  }
  const cw = Math.max(1, Math.ceil(w));
  const ch = Math.max(1, Math.ceil(h));
  if (scratchCanvas.width !== cw || scratchCanvas.height !== ch) {
    scratchCanvas.width = cw;
    scratchCanvas.height = ch;
  } else {
    scratchCtx.clearRect(0, 0, cw, ch);
  }
  return scratchCtx;
}

export function drawGroundShadow(ctx, x, feetY, width) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x, feetY + 2, width * 0.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawActor(ctx, framesMap, actor, drawBodyH, manifestCanvas, options = {}) {
  const {
    loop = true,
    alpha = 1,
    flashWhite = false,
    tintColor = null,
    auraColor = null,
    offsetY = 0,
    tiltRad = 0,
    scaleX = 1,
    scaleY = 1
  } = options;

  const list = framesMap[actor.anim] || framesMap.idle;
  if (!list || list.length === 0) return;

  const fps = ANIMATION_FPS[actor.anim] ?? 10;
  const rawIndex = Math.floor((actor.animTime || 0) * fps);
  const idx = loop ? rawIndex % list.length : Math.min(rawIndex, list.length - 1);
  const img = list[idx];
  if (!img) return;

  const scale = drawBodyH / manifestCanvas.bodyH;
  const dw = manifestCanvas.w * scale;
  const dh = manifestCanvas.h * scale;
  const ax = (manifestCanvas.w / 2) * scale;
  const ay = manifestCanvas.feetY * scale;

  ctx.save();
  ctx.translate(actor.x, actor.feet + offsetY);
  if (actor.face < 0) ctx.scale(-1, 1);
  if (tiltRad) ctx.rotate(tiltRad);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
  ctx.globalAlpha = alpha;

  if (auraColor) {
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = 18;
  }

  if (flashWhite || tintColor) {
    const sctx = getScratch(dw, dh);
    sctx.globalCompositeOperation = 'source-over';
    sctx.drawImage(img, 0, 0, dw, dh);
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = flashWhite ? 'rgba(255, 255, 255, 0.6)' : tintColor;
    sctx.fillRect(0, 0, dw, dh);
    sctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(scratchCanvas, -ax, -ay, dw, dh);
  } else {
    ctx.drawImage(img, -ax, -ay, dw, dh);
  }

  ctx.restore();
}
