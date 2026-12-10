// js/main.js
// AetherBlade — 2D Action Platformer Engine & Game Loop

import * as audio from './audio.js?v=9';
import { isDown, wasJustPressed, endInputFrame } from './input.js?v=5';
import { body, overlap } from './engine/entities.js?v=5';
import { integrate, hasGroundAhead } from './engine/physics.js?v=5';
import { loadAllAssets } from './assets.js?v=1';
import { drawActor, drawGroundShadow, ANIMATION_FPS } from './sprites.js?v=8';
import { loadSettings } from './settings.js?v=1';
import { spawnCoins, drawCoins } from './coins.js?v=1';
import { spawnEnemies, drawEnemy } from './enemies.js?v=1';
import { createProjectile, drawProjectiles } from './projectiles.js?v=1';
import { spawnPotion, drawPotion } from './potion.js?v=1';
import { drawScrollingBackground, drawStyledPlatform, drawLadder } from './terrain.js?v=2';
import { drawExitPortal } from './portal.js?v=1';
import {
  createAmbientParticles,
  updateAmbientParticles,
  drawAmbientParticles,
  drawSlashArcs,
  drawImpacts,
  drawParticles,
  drawFloatingTexts
} from './effects.js?v=2';
import { STYLES, SPELLS, SPELL_ORDER } from './styles.js?v=12';
import { chooseStyle } from './heroSelect.js?v=12';
import levels from '../levels/index.js?v=11';

// DOM Elements
const gameContainerEl = document.getElementById('game-container');
const dangerVignetteEl = document.getElementById('danger-vignette');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const healthEl = document.getElementById('health');
const scoreEl = document.getElementById('score');
const coinsEl = document.getElementById('coins');
const killsEl = document.getElementById('kills');
const spellBadgeEl = document.getElementById('spell-badge');
const spellIconEl = document.getElementById('spell-icon');
const spellNameEl = document.getElementById('spell-name');
const levelBadgeEl = document.getElementById('level-badge');
const levelBadgeTextEl = document.getElementById('level-badge-text');
const lockToastEl = document.getElementById('lock-toast');
const levelModalEl = document.getElementById('level-modal');
const realmsGridEl = document.getElementById('realms-grid');
const realmsFeedbackEl = document.getElementById('realms-feedback');
const realmsCloseBtn = document.getElementById('realms-close');
const touchToggleBtn = document.getElementById('touch-toggle-btn');
const touchControlsEl = document.getElementById('touch-controls');
const musicBtn = document.getElementById('music-btn');
const muteBtn = document.getElementById('mute-btn');
const pauseBtn = document.getElementById('pause-btn');

const comboHudEl = document.getElementById('combo-hud');
const comboCountEl = document.getElementById('combo-count');

const bossHudEl = document.getElementById('boss-hud');
const bossNameEl = document.getElementById('boss-name');
const bossHpTextEl = document.getElementById('boss-hp-text');
const bossBarLagEl = document.getElementById('boss-bar-lag');
const bossBarFillEl = document.getElementById('boss-bar-fill');

const overlayEl = document.getElementById('overlay');
const overlayCrestEl = document.getElementById('overlay-crest');
const overlayEyebrowEl = document.getElementById('overlay-eyebrow');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayTextEl = document.getElementById('overlay-text');
const overlayStatsEl = document.getElementById('overlay-stats');
const resumeBtn = document.getElementById('resume');
const startBtn = document.getElementById('start');
const nextLevelBtn = document.getElementById('next-level');
const changeHeroBtn = document.getElementById('change-hero');

const arenaNavEl = document.getElementById('arena-nav');
const headerHeroesBtn = document.getElementById('header-heroes-btn');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const footerHeroEl = document.getElementById('footer-hero-name');
const footerBestEl = document.getElementById('footer-best-score');
const footerEditionEl = document.getElementById('footer-edition');

const HIGH_SCORE_KEY = 'shadowArenaHighScore';
const VIEW_W = 1920;
const VIEW_H = 1080;
let viewW = VIEW_W;
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

function syncCanvasAspect() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = rect.width / rect.height;
  let nextW = Math.min(2880, Math.max(1280, Math.round(VIEW_H * ratio)));
  if (Math.abs(nextW - VIEW_W) <= 10) nextW = VIEW_W;
  if (canvas.width !== nextW || canvas.height !== VIEW_H) {
    viewW = nextW;
    canvas.width = nextW;
    canvas.height = VIEW_H;
  }
}

window.addEventListener('resize', syncCanvasAspect);
window.addEventListener('orientationchange', () => setTimeout(syncCanvasAspect, 140));
document.addEventListener('fullscreenchange', () => setTimeout(syncCanvasAspect, 80));

// Populate Top Bar Arena Switcher dynamically — all 5 realms visible, sequential unlock from Level 1
let selectedArenaIdx = 0;
let maxUnlockedLevel = 0;
let lockToastTimer = null;
let wasPlayingBeforeRealms = false;

const LOCK_SVG = '<svg class="arena-lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 10h-1V7a4 4 0 1 0-8 0v3H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zm-7-3a2 2 0 1 1 4 0v3h-4V7z" fill="currentColor"/></svg>';
const CHECK_SVG = '<svg class="arena-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 16.2L5.3 12l-1.4 1.4L9.5 19 20.5 8l-1.4-1.4z" fill="currentColor"/></svg>';
const REALM_ACCENTS = {
  forest: '#34d399',
  cave: '#38bdf8',
  dungeon: '#c084fc',
  sakura: '#f472b6',
  sky: '#fde047'
};

function showLockToast(msg) {
  if (!lockToastEl) return;
  lockToastEl.textContent = msg;
  lockToastEl.classList.remove('hidden');
  clearTimeout(lockToastTimer);
  lockToastTimer = setTimeout(() => {
    lockToastEl.classList.add('hidden');
  }, 2400);
}

function triggerShake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function switchToUnlockedLevel(idx) {
  selectedArenaIdx = idx;
  updateArenaNavUI(idx);
  if (player) {
    carry = null;
    spawnLevel(idx, false);
    state = 'playing';
    audio.startBgm(level.theme);
    hideOverlay();
    focusGame();
  }
}

const arenaButtons = [];
if (arenaNavEl) {
  arenaNavEl.innerHTML = '';
  levels.forEach((lv, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'arena-pill';
    btn.dataset.level = String(i);
    btn.addEventListener('click', () => {
      if (i > maxUnlockedLevel) {
        audio.playLocked();
        triggerShake(btn);
        showLockToast(`Selesaikan Level ${i} (${levels[i - 1].shortName}) dulu untuk membuka ${lv.shortName}!`);
        return;
      }
      audio.playUIClick();
      switchToUnlockedLevel(i);
    });
    arenaNavEl.append(btn);
    arenaButtons.push(btn);
  });
}

function updateArenaNavUI(activeIdx) {
  arenaButtons.forEach((btn, i) => {
    const lv = levels[i];
    const locked = i > maxUnlockedLevel;
    const cleared = i < maxUnlockedLevel;
    btn.classList.toggle('active', i === activeIdx);
    btn.classList.toggle('locked', locked);
    btn.classList.toggle('cleared', cleared);
    const statusIcon = locked ? LOCK_SVG : cleared ? CHECK_SVG : '';
    btn.innerHTML = `<span class="arena-roman">${ROMAN_NUMERALS[i] || (i + 1)}</span><span>${lv.shortName}</span>${statusIcon}`;
    btn.title = locked
      ? `Terkunci — selesaikan Level ${i} (${levels[i - 1].shortName}) terlebih dahulu`
      : `Mainkan ${lv.name}`;
  });
}

function renderRealmsGrid() {
  if (!realmsGridEl) return;
  realmsGridEl.innerHTML = '';
  levels.forEach((lv, i) => {
    const locked = i > maxUnlockedLevel;
    const cleared = i < maxUnlockedLevel;
    const isCurrent = i === levelIndex;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'realm-card';
    if (isCurrent) card.classList.add('current');
    if (locked) card.classList.add('locked');
    card.style.setProperty('--realm-accent', REALM_ACCENTS[lv.theme] || '#f3c86a');

    const thumb = document.createElement('div');
    thumb.className = 'realm-thumb';
    const img = new Image();
    img.src = lv.backgroundSrc || `assets/processed/backgrounds/${lv.backgroundKey}.jpg`;
    img.alt = lv.name;
    thumb.append(img);
    if (locked) {
      const veil = document.createElement('div');
      veil.className = 'realm-lock-veil';
      veil.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 10h-1V7a4 4 0 1 0-8 0v3H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zm-7-3a2 2 0 1 1 4 0v3h-4V7z" fill="currentColor"/></svg>';
      thumb.append(veil);
    }

    const num = document.createElement('div');
    num.className = 'realm-num';
    num.textContent = `LEVEL ${lv.id}`;

    const title = document.createElement('div');
    title.className = 'realm-title';
    title.textContent = lv.shortName;

    const boss = document.createElement('div');
    boss.className = 'realm-boss';
    boss.textContent = lv.boss?.name || '';

    const status = document.createElement('div');
    const statusClass = locked ? 'locked' : isCurrent ? 'current' : cleared ? 'cleared' : 'unlocked';
    status.className = `realm-status ${statusClass}`;
    status.textContent = locked ? 'LOCKED' : isCurrent ? 'PLAYING' : cleared ? 'CLEARED' : 'UNLOCKED';

    card.append(thumb, num, title, boss, status);

    card.addEventListener('click', () => {
      if (locked) {
        audio.playLocked();
        triggerShake(card);
        if (realmsFeedbackEl) {
          realmsFeedbackEl.textContent = `Selesaikan Level ${i} (${levels[i - 1].shortName}) terlebih dahulu untuk membuka ${lv.name}!`;
          realmsFeedbackEl.classList.remove('hidden');
        }
        return;
      }
      audio.playUIClick();
      wasPlayingBeforeRealms = false;
      closeLevelModal(false);
      switchToUnlockedLevel(i);
    });

    realmsGridEl.append(card);
  });
}

function openLevelModal() {
  if (!levelModalEl) return;
  audio.playUIClick();
  wasPlayingBeforeRealms = state === 'playing';
  if (wasPlayingBeforeRealms) state = 'paused';
  if (realmsFeedbackEl) realmsFeedbackEl.classList.add('hidden');
  renderRealmsGrid();
  levelModalEl.classList.remove('hidden');
}

function closeLevelModal(resumeIfPlaying = true) {
  if (!levelModalEl || levelModalEl.classList.contains('hidden')) return;
  levelModalEl.classList.add('hidden');
  if (resumeIfPlaying && wasPlayingBeforeRealms && state === 'paused') {
    state = 'playing';
  }
  wasPlayingBeforeRealms = false;
  focusGame();
}

levelBadgeEl?.addEventListener('click', openLevelModal);
realmsCloseBtn?.addEventListener('click', () => {
  audio.playUIClick();
  closeLevelModal(true);
});
levelModalEl?.addEventListener('click', (e) => {
  if (e.target === levelModalEl) closeLevelModal(true);
});

function updateFooterUI(heroLabel = null) {
  if (heroLabel && footerHeroEl) footerHeroEl.textContent = heroLabel;
  if (footerBestEl) footerBestEl.textContent = `Best: ${getHighScore()}`;
  if (footerEditionEl) footerEditionEl.textContent = `${Object.keys(STYLES).length} Champions · ${levels.length} Realms`;
}

document.body.dataset.theme = levels[selectedArenaIdx]?.theme || 'forest';
gameContainerEl.dataset.theme = levels[selectedArenaIdx]?.theme || 'forest';
updateArenaNavUI(selectedArenaIdx);
updateFooterUI('Select Your Champion');

headerHeroesBtn?.addEventListener('click', () => {
  audio.playUIClick();
  location.reload();
});

fullscreenBtn?.addEventListener('click', () => {
  audio.playUIClick();
  if (!document.fullscreenElement) {
    const fsTarget = window.innerWidth <= 900 ? document.documentElement : gameContainerEl;
    fsTarget.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
  focusGame();
});

// Boot: load assets and wait for champion selection
const assetsPromise = loadAllAssets();
const gameSettings = await loadSettings();
const chosenStyleKey = await chooseStyle(STYLES, () => audio.playUIClick(), gameSettings.hero);
const styleCfg = STYLES[chosenStyleKey] || STYLES.nyx;
const assets = await assetsPromise;
const activeHeroSprites = assets.heroes?.[styleCfg.heroKey] || assets.hero;
if (gameSettings.music === false) musicBtn.classList.toggle('dimmed', audio.toggleMusic());
if (gameSettings.sound === false) {
  const m = audio.toggleMute();
  setMuteIcon(m);
  muteBtn.classList.toggle('dimmed', m);
}
updateFooterUI(`${styleCfg.label} · ${styleCfg.powerName}`);

// Game State
let levelIndex = selectedArenaIdx;

let state = 'ready'; // 'ready' | 'playing' | 'paused' | 'levelclear' | 'gameover' | 'victory'
let carry = null;
const startSpellKey = SPELLS[gameSettings.startSpell] ? gameSettings.startSpell : styleCfg.startSpell;
let spellIndex = Math.max(0, SPELL_ORDER.indexOf(startSpellKey));

let level = null;
let player = null;
let enemies = [];
let coins = [];
let potion = null;
let projectiles = [];
let impacts = [];
let particles = [];
let floatingTexts = [];
let slashArcs = [];
let ambientParticles = [];

let score = 0;
let kills = 0;
let totalEnemies = 0;
let coinsCollected = 0;
let totalCoins = 0;
let elapsed = 0;
let hitStopTimer = 0;
let screenShake = 0;
let exitWarnCooldown = 0;
let cameraX = 0;
let cameraLookAhead = 95;
let mouseSword = false;
let mouseSpell = false;
let comboCount = 0;
let comboTimer = 0;

// ---------------------------------------------------------------------------
// High Score Helper
// ---------------------------------------------------------------------------
function getHighScore() {
  try {
    return parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(val) {
  try {
    const prev = getHighScore();
    if (val > prev) {
      localStorage.setItem(HIGH_SCORE_KEY, String(val));
      updateFooterUI();
      return val;
    }
    return prev;
  } catch {
    return val;
  }
}

// ---------------------------------------------------------------------------
// Level Setup
// ---------------------------------------------------------------------------
function spawnLevel(idx, keepCarry = false) {
  levelIndex = idx;
  level = levels[levelIndex];
  canvas.width = viewW;
  canvas.height = VIEW_H;
  syncCanvasAspect();
  cameraX = 0;
  cameraLookAhead = 95;
  const theme = level.theme || 'forest';
  document.body.dataset.theme = theme;
  gameContainerEl.dataset.theme = theme;
  updateArenaNavUI(levelIndex);
  updateFooterUI();
  comboCount = 0;
  comboTimer = 0;

  const pCfg = level.player;
  const maxHp = (keepCarry && carry ? carry.maxHealth : pCfg.maxHealth) + (keepCarry ? 0 : styleCfg.maxHpBonus);
  const hp = keepCarry && carry ? Math.min(maxHp, Math.max(1, carry.health)) : maxHp;
  score = keepCarry && carry ? carry.score : 0;

  player = {
    ...body(pCfg.x, pCfg.feet, pCfg.w, pCfg.h),
    drawBodyH: pCfg.drawBodyH,
    speed: pCfg.speed + styleCfg.speedBonus,
    walkSpeed: pCfg.walkSpeed,
    jumpForce: pCfg.jump,
    doubleJumpForce: pCfg.doubleJump,
    climbSpeed: pCfg.climbSpeed || 210,
    health: hp,
    maxHealth: maxHp,
    jumpsLeft: 2,
    invuln: 0,
    hurtTimer: 0,
    attackTimer: 0,
    attackType: null,
    attackCooldown: 0,
    swordHitIds: new Set(),
    defending: false,
    defendHold: 0,
    defendCooldown: 0,
    climbing: null,
    ladderLock: 0,
    stepTimer: 0,
    visualTilt: 0,
    healGlow: 0,
    dieTimer: 0
  };

  // Spawn Coins (js/coins.js)
  coins = spawnCoins(level);
  coinsCollected = 0;
  totalCoins = coins.length;

  // Spawn Enemies & Boss (js/enemies.js)
  enemies = spawnEnemies(level);
  kills = 0;
  totalEnemies = enemies.length;

  // Health Potion (js/potion.js)
  potion = spawnPotion(level);

  projectiles = [];
  impacts = [];
  particles = [];
  floatingTexts = [];
  slashArcs = [];
  ambientParticles = createAmbientParticles(level);
  hitStopTimer = 0;
  screenShake = 0;
  exitWarnCooldown = 0;

  updateHUD();
}

// ---------------------------------------------------------------------------
// HUD & Overlay Control
// ---------------------------------------------------------------------------
function setMuteIcon(muted) {
  muteBtn.innerHTML = muted
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h4l5 4.2V5.3L8 9.5H4zm12.3.9l2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h4l5 4.2V5.3L8 9.5H4zm11.8 2.5a4.5 4.5 0 0 0-2.1-3.8v7.6a4.5 4.5 0 0 0 2.1-3.8zm2.4 0a7.2 7.2 0 0 0-4.5-6.6v2.1a5.2 5.2 0 0 1 0 9v2.1a7.2 7.2 0 0 0 4.5-6.6z" fill="currentColor"/></svg>';
}

function updateHUD() {
  const full = Math.max(0, player.health);
  const maxHp = Math.max(full, player.maxHealth);
  let heartsHtml = '';
  for (let i = 0; i < maxHp; i++) {
    const cls = i < full ? 'heart-svg full' : 'heart-svg empty';
    heartsHtml += `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.8-4.4-9.3-8.1C.7 9.9 2.2 5.2 6.5 4.5c2.2-.4 4.3.7 5.5 2.4 1.2-1.7 3.3-2.8 5.5-2.4 4.3.7 5.8 5.4 3.8 8.4C18.8 16.6 12 21 12 21z" fill="currentColor"/></svg>`;
  }
  healthEl.innerHTML = heartsHtml;
  dangerVignetteEl.classList.toggle('active', player.alive && player.health <= 2);
  scoreEl.textContent = String(score);
  const allCoinsGot = totalCoins > 0 && coinsCollected >= totalCoins;
  coinsEl.textContent = allCoinsGot ? `${coinsCollected}/${totalCoins} ✓` : `${coinsCollected}/${totalCoins}`;
  coinsEl.parentElement?.classList.toggle('complete', allCoinsGot);
  killsEl.textContent = `${kills}/${totalEnemies}`;

  const spell = SPELLS[SPELL_ORDER[spellIndex]];
  spellNameEl.textContent = spell.label;
  spellIconEl.src = `assets/processed/projectiles/${spell.key}.png?v=4`;
  spellIconEl.style.filter = `drop-shadow(0 0 8px ${spell.color})`;
  spellBadgeEl.style.setProperty('--spell-color', spell.color);
  (levelBadgeTextEl || levelBadgeEl).textContent = `Lv ${level.id} · ${level.shortName}`;

  if (comboCount >= 2 && comboTimer > 0) {
    comboHudEl.classList.remove('hidden');
    comboCountEl.textContent = `${comboCount}x`;
  } else {
    comboHudEl.classList.add('hidden');
  }

  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (boss) {
    const showBoss = level.width <= VIEW_W || cameraX > 650 || boss.hp < boss.maxHp;
    bossHudEl.classList.toggle('hidden', !showBoss);
    bossNameEl.textContent = boss.name.toUpperCase();
    bossHpTextEl.textContent = `${boss.hp} / ${boss.maxHp}`;
    const pct = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    bossBarFillEl.style.width = pct;
    bossBarLagEl.style.width = pct;
  } else {
    bossHudEl.classList.add('hidden');
  }
}

const CREST_SVGS = {
  ready: '<svg viewBox="0 0 24 24"><path d="M12 2l2.4 5.2L20 9.6l-5.6 2.4L12 17.2l-2.4-5.2L4 9.6l5.6-2.4L12 2zm0 16.5l5 3.5-1.2-5.5L20 13l-5.8-.5L12 7l-2.2 5.5L4 13l4.2 3.5L7 22l5-3.5z" fill="currentColor"/></svg>',
  paused: '<svg viewBox="0 0 24 24"><path d="M6.5 5h4v14h-4V5zm7 0h4v14h-4V5z" fill="currentColor"/></svg>',
  levelclear: '<svg viewBox="0 0 24 24"><path d="M5 16L3 7l5.5 4L12 5l3.5 6L21 7l-2 9H5zm1 2h12v2H6v-2z" fill="currentColor"/></svg>',
  victory: '<svg viewBox="0 0 24 24"><path d="M5 16L3 7l5.5 4L12 5l3.5 6L21 7l-2 9H5zm1 2h12v2H6v-2z" fill="currentColor"/></svg>',
  gameover: '<svg viewBox="0 0 24 24"><path d="M12 3C7.6 3 4 6.3 4 10.4c0 2.5 1.3 4.7 3.3 6v2.1c0 .8.7 1.5 1.5 1.5h6.4c.8 0 1.5-.7 1.5-1.5v-2.1c2-1.3 3.3-3.5 3.3-6C20 6.3 16.4 3 12 3zm-3 9.2a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2zm6 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2z" fill="currentColor"/></svg>'
};

function showOverlay(mode) {
  overlayEl.dataset.mode = mode;
  overlayEl.classList.remove('hidden');
  resumeBtn.classList.add('hidden');
  startBtn.classList.add('hidden');
  nextLevelBtn.classList.add('hidden');
  overlayStatsEl.classList.add('hidden');
  if (overlayCrestEl) {
    overlayCrestEl.innerHTML = CREST_SVGS[mode] || CREST_SVGS.ready;
  }

  if (mode === 'ready') {
    overlayEyebrowEl.textContent = `LEVEL ${level.id} OF ${levels.length}`;
    overlayTitleEl.textContent = level.name.toUpperCase();
    overlayTextEl.textContent = level.description;
    startBtn.textContent = 'START GAME';
    startBtn.classList.remove('hidden');
  } else if (mode === 'paused') {
    overlayEyebrowEl.textContent = 'PAUSED';
    overlayTitleEl.textContent = level.name.toUpperCase();
    overlayTextEl.textContent = 'Take a breather, warrior. Press P or Resume to jump back in.';
    resumeBtn.classList.remove('hidden');
    startBtn.textContent = 'RESTART LEVEL';
    startBtn.classList.remove('hidden');
  } else if (mode === 'levelclear') {
    overlayEyebrowEl.textContent = `LEVEL ${level.id} CLEARED!`;
    overlayTitleEl.textContent = `${level.shortName.toUpperCase()} CONQUERED`;
    overlayTextEl.textContent = 'Your health and score carry over into the next arena!';
    showStatsBanner();
    nextLevelBtn.classList.remove('hidden');
  } else if (mode === 'gameover') {
    const best = saveHighScore(score);
    overlayEyebrowEl.textContent = 'DEFEATED';
    overlayTitleEl.textContent = 'GAME OVER';
    overlayTextEl.textContent = `You fell in ${level.name}. High Score: ${best}`;
    showStatsBanner();
    startBtn.textContent = 'TRY AGAIN';
    startBtn.classList.remove('hidden');
  } else if (mode === 'victory') {
    const best = saveHighScore(score);
    overlayEyebrowEl.textContent = 'ALL ARENAS CONQUERED';
    overlayTitleEl.textContent = 'VICTORY!';
    overlayTextEl.textContent = `You defeated every warlord and mastered AetherBlade! Best Score: ${best}`;
    showStatsBanner();
    startBtn.textContent = 'PLAY AGAIN';
    startBtn.classList.remove('hidden');
  }
}

function showStatsBanner() {
  overlayStatsEl.innerHTML =
    `<div class="stat-card">` +
      `<svg viewBox="0 0 24 24" class="stat-svg gold"><path d="M12 2.2l2.6 6.4 6.9.6-5.2 4.5 1.6 6.8L12 16.9 6.1 20.5l1.6-6.8-5.2-4.5 6.9-.6z" fill="currentColor"/></svg>` +
      `<div class="stat-meta"><span class="stat-label">SCORE</span><span class="stat-val">${score}</span></div>` +
    `</div>` +
    `<div class="stat-card">` +
      `<span class="coin-icon stat-coin">$</span>` +
      `<div class="stat-meta"><span class="stat-label">COINS</span><span class="stat-val">${coinsCollected}/${totalCoins}</span></div>` +
    `</div>` +
    `<div class="stat-card">` +
      `<svg viewBox="0 0 24 24" class="stat-svg rose"><path d="M12 3C7.6 3 4 6.3 4 10.4c0 2.5 1.3 4.7 3.3 6v2.1c0 .8.7 1.5 1.5 1.5h6.4c.8 0 1.5-.7 1.5-1.5v-2.1c2-1.3 3.3-3.5 3.3-6C20 6.3 16.4 3 12 3z" fill="currentColor"/></svg>` +
      `<div class="stat-meta"><span class="stat-label">KILLS</span><span class="stat-val">${kills}/${totalEnemies}</span></div>` +
    `</div>`;
  overlayStatsEl.classList.remove('hidden');
}

function hideOverlay() {
  overlayEl.classList.add('hidden');
}

function focusGame() {
  if (document.activeElement && document.activeElement !== canvas) {
    document.activeElement.blur?.();
  }
  canvas.focus({ preventScroll: true });
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  focusGame();
  if (state !== 'playing' || !player?.alive) return;
  if (e.button === 2) {
    mouseSpell = true;
  } else if (e.button === 0) {
    mouseSword = true;
  }
});

spellBadgeEl.addEventListener('click', () => {
  spellIndex = (spellIndex + 1) % SPELL_ORDER.length;
  const sp = SPELLS[SPELL_ORDER[spellIndex]];
  audio.playSpellSwitch();
  if (player) addFloatingText(player.x, player.feet - player.h - 24, sp.label, sp.color);
  updateHUD();
  focusGame();
});

// UI Button Bindings
startBtn.addEventListener('click', () => {
  audio.playUIClick();
  if (state === 'victory') {
    carry = null;
    spawnLevel(0, false);
  } else if (state === 'gameover' || state === 'paused') {
    spawnLevel(levelIndex, false);
  }
  state = 'playing';
  audio.startBgm(level.theme);
  hideOverlay();
  focusGame();
});

resumeBtn.addEventListener('click', () => {
  if (state === 'paused') {
    audio.playUIClick();
    state = 'playing';
    audio.startBgm(level.theme);
    hideOverlay();
    focusGame();
  }
});

nextLevelBtn.addEventListener('click', () => {
  if (state === 'levelclear' && levelIndex + 1 < levels.length) {
    audio.playUIClick();
    maxUnlockedLevel = Math.max(maxUnlockedLevel, levelIndex + 1);
    carry = { health: player.health, maxHealth: player.maxHealth, score };
    spawnLevel(levelIndex + 1, true);
    state = 'playing';
    audio.startBgm(level.theme);
    hideOverlay();
    focusGame();
  }
});

changeHeroBtn.addEventListener('click', () => {
  audio.playUIClick();
  location.reload();
});

pauseBtn.addEventListener('click', () => {
  audio.playUIClick();
  if (state === 'playing') {
    state = 'paused';
    showOverlay('paused');
  } else if (state === 'paused') {
    state = 'playing';
    hideOverlay();
    focusGame();
  }
});

touchToggleBtn.addEventListener('click', () => {
  audio.playUIClick();
  touchControlsEl.classList.toggle('force-show');
  focusGame();
});

musicBtn.addEventListener('click', () => {
  const mm = audio.toggleMusic();
  musicBtn.classList.toggle('dimmed', mm);
  focusGame();
});

muteBtn.addEventListener('click', () => {
  const m = audio.toggleMute();
  setMuteIcon(m);
  muteBtn.classList.toggle('dimmed', m);
  focusGame();
});

// ---------------------------------------------------------------------------
// Effects Helpers
// ---------------------------------------------------------------------------
function addFloatingText(x, y, text, color = '#fbbf24') {
  floatingTexts.push({ x, y, text, color, age: 0, dur: 0.9 });
}

function spawnParticles(x, y, color, count = 10, speed = 220) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = speed * (0.45 + Math.random() * 0.75);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      r: 3 + Math.random() * 4,
      color,
      age: 0,
      dur: 0.35 + Math.random() * 0.25
    });
  }
}

function damageEnemy(enemy, dmg, knockDir, source = 'hit', freezeDur = 0) {
  if (!enemy.alive) return;
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.flashTimer = 0.14;
  enemy.hurtTimer = 0.22;
  enemy.vx = knockDir * (enemy.isBoss ? 140 : 320);
  if (freezeDur > 0) {
    enemy.slowTimer = Math.max(enemy.slowTimer, freezeDur);
  }
  comboCount++;
  comboTimer = 3.2;
  if (comboCount >= 3) {
    score += comboCount * 5;
  }
  audio.playHit(freezeDur > 0 ? 'ice' : source);
  addFloatingText(enemy.x, enemy.feet - enemy.h - 14, `-${dmg}`, freezeDur > 0 ? '#7dd3fc' : '#f87171');
  spawnParticles(enemy.x, enemy.feet - enemy.h * 0.55, freezeDur > 0 ? '#7dd3fc' : '#fca5a5', 10, 220);

  if (enemy.hp <= 0) {
    enemy.alive = false;
    enemy.anim = 'die';
    enemy.animTime = 0;
    enemy.vx = 0;
    kills++;
    score += enemy.scoreValue;
    addFloatingText(enemy.x, enemy.feet - enemy.h - 38, `+${enemy.scoreValue}`, '#fbbf24');
    if (enemy.isBoss) {
      audio.playBossDefeat();
      screenShake = 0.35;
      hitStopTimer = 0.08;
      spawnParticles(enemy.x, enemy.feet - enemy.h * 0.5, '#fbbf24', 24, 340);
      addFloatingText(enemy.x, enemy.feet - enemy.h - 70, 'BOSS DEFEATED!', '#fbbf24');
    } else {
      audio.playEnemyDie();
      hitStopTimer = 0.03;
    }
  } else {
    hitStopTimer = 0.025;
  }
  updateHUD();
}

function damagePlayer(dmg, sourceX) {
  if (!player.alive || player.invuln > 0) return;

  if (player.defending) {
    // Blocked! Sparks and small knockback on attacker
    audio.playBlock();
    spawnParticles(player.x + player.face * 28, player.feet - player.h * 0.55, '#38bdf8', 12, 240);
    addFloatingText(player.x, player.feet - player.h - 16, 'BLOCKED', '#7dd3fc');
    player.invuln = 0.35;
    return;
  }

  comboCount = 0;
  comboTimer = 0;

  player.health = Math.max(0, player.health - dmg);
  player.invuln = 1.1;
  player.hurtTimer = 0.16;
  player.climbing = null;
  player.vy = -340;
  player.vx = (player.x >= sourceX ? 1 : -1) * 260;
  screenShake = 0.22;
  audio.playHurt();
  spawnParticles(player.x, player.feet - player.h * 0.5, '#fb7185', 12, 240);
  addFloatingText(player.x, player.feet - player.h - 16, `-${dmg} ❤️`, '#fb7185');

  if (player.health <= 0) {
    player.alive = false;
    player.anim = 'die';
    player.animTime = 0;
    player.dieTimer = 0;
    player.vx = 0;
  }
  updateHUD();
}

// ---------------------------------------------------------------------------
// Update Loop
// ---------------------------------------------------------------------------
function update(dt) {
  elapsed += dt;

  // Global shortcuts
  if (wasJustPressed('KeyM')) {
    const m = audio.toggleMute();
    setMuteIcon(m);
    muteBtn.classList.toggle('dimmed', m);
  }

  if (wasJustPressed('KeyB')) {
    const mm = audio.toggleMusic();
    musicBtn.classList.toggle('dimmed', mm);
  }

  if (levelModalEl && !levelModalEl.classList.contains('hidden')) {
    if (wasJustPressed('Escape')) closeLevelModal(true);
    return;
  }

  if (wasJustPressed('KeyP', 'Escape')) {
    if (state === 'playing') {
      state = 'paused';
      showOverlay('paused');
      return;
    } else if (state === 'paused') {
      state = 'playing';
      hideOverlay();
      return;
    }
  }

  if (wasJustPressed('KeyR') && (state === 'playing' || state === 'paused' || state === 'gameover')) {
    spawnLevel(levelIndex, false);
    state = 'playing';
    hideOverlay();
    focusGame();
    return;
  }

  if (state !== 'playing') {
    if (wasJustPressed('Enter', 'Space')) {
      if (state === 'ready' || state === 'gameover' || state === 'victory') {
        startBtn.click();
      } else if (state === 'levelclear') {
        nextLevelBtn.click();
      } else if (state === 'paused') {
        resumeBtn.click();
      }
    }
    return;
  }

  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) {
      comboCount = 0;
      comboHudEl.classList.add('hidden');
    }
  }
  if (hitStopTimer > 0) {
    hitStopTimer -= dt;
    return;
  }

  updatePlayer(dt);
  updateCamera(dt);
  updateProjectiles(dt);
  updateEnemies(dt);
  updateItemsAndExit(dt);
  updateEffects(dt);
  updateAmbientParticles(ambientParticles, dt, level, elapsed);
}

function updateCamera(dt) {
  const maxCamX = Math.max(0, level.width - viewW);
  if (maxCamX <= 0) {
    cameraX = 0;
    return;
  }
  const targetLook = player.face * 95;
  cameraLookAhead += (targetLook - cameraLookAhead) * Math.min(1, 3.2 * dt);
  const desiredCamX = Math.max(0, Math.min(maxCamX, player.x - viewW * 0.42 + cameraLookAhead));
  cameraX += (desiredCamX - cameraX) * Math.min(1, 7.0 * dt);

  const boss = enemies.find((e) => e.isBoss && e.alive);
  if (boss) {
    const showBoss = cameraX > 650 || boss.hp < boss.maxHp;
    bossHudEl.classList.toggle('hidden', !showBoss);
  }
}

function updatePlayer(dt) {
  if (!player.alive) {
    player.anim = 'die';
    player.animTime += dt;
    player.dieTimer += dt;
    integrate(player, dt, level);
    if (player.dieTimer >= 1.15) {
      state = 'gameover';
      showOverlay('gameover');
    }
    return;
  }

  player.invuln = Math.max(0, player.invuln - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.defendCooldown = Math.max(0, player.defendCooldown - dt);
  player.ladderLock = Math.max(0, player.ladderLock - dt);
  player.healGlow = Math.max(0, player.healGlow - dt);

  // Switch spell (Q)
  if (wasJustPressed('KeyQ')) {
    spellIndex = (spellIndex + 1) % SPELL_ORDER.length;
    const sp = SPELLS[SPELL_ORDER[spellIndex]];
    audio.playSpellSwitch();
    addFloatingText(player.x, player.feet - player.h - 24, sp.label, sp.color);
    updateHUD();
  }

  const moveLeft = isDown('KeyA', 'ArrowLeft');
  const moveRight = isDown('KeyD', 'ArrowRight');
  const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
  const walkingSlow = isDown('ShiftLeft', 'ShiftRight');
  const climbUp = isDown('KeyW', 'ArrowUp');
  const climbDown = isDown('KeyS', 'ArrowDown');

  // Defend (hold L)
  const wantDefend = isDown('KeyL') && player.grounded && !player.climbing && player.hurtTimer <= 0 && player.attackTimer <= 0 && player.defendCooldown <= 0;
  if (wantDefend) {
    player.defending = true;
    player.defendHold += dt;
    player.vx = 0;
    if (player.defendHold >= 1.2) {
      // Shockwave Push!
      triggerDefendPush();
      player.defending = false;
      player.defendHold = 0;
      player.defendCooldown = 0.9;
    }
  } else {
    if (player.defending && player.defendHold > 0.1) {
      player.defendCooldown = 0.25;
    }
    player.defending = false;
    player.defendHold = 0;
  }

  // Ladder grabbing
  if (!player.climbing && player.ladderLock <= 0 && !player.defending && (climbUp || climbDown) && level.ladders.length > 0) {
    for (const lad of level.ladders) {
      const withinX = Math.abs(player.x - (lad.x + lad.w / 2)) <= lad.w * 0.65;
      const topY = lad.y;
      const botY = lad.y + lad.h;
      const nearTopToDescend = climbDown && Math.abs(player.feet - topY) <= 18;
      const alongLadder = player.feet >= topY - 8 && player.feet <= botY + 12;
      if (withinX && (nearTopToDescend || (climbUp && alongLadder && player.feet > topY + 6))) {
        player.climbing = lad;
        player.x = lad.x + lad.w / 2;
        player.vx = 0;
        player.vy = 0;
        player.grounded = false;
        player.jumpsLeft = 2;
        if (nearTopToDescend) player.feet = topY + 12;
        break;
      }
    }
  }

  // Climbing state (locked to ladder center, rung-synced vertical animation)
  if (player.climbing) {
    const lad = player.climbing;
    const ladCx = lad.x + lad.w / 2;
    const topY = lad.y;
    const botY = lad.y + lad.h;
    const prevFeet = player.feet;

    player.x += (ladCx - player.x) * Math.min(1, 20 * dt);
    player.vx = 0;
    player.vy = ((climbDown ? 1 : 0) - (climbUp ? 1 : 0)) * player.climbSpeed;
    player.feet += player.vy * dt;
    player.visualTilt = 0;

    if (wasJustPressed('Space')) {
      player.climbing = null;
      player.ladderLock = 0.25;
      player.vx = moveDir * player.speed * 0.85;
      if (moveDir !== 0) player.face = moveDir;
      player.vy = -player.jumpForce * 0.9;
      player.jumpsLeft = 1;
      audio.playJump();
    } else if (player.feet <= topY) {
      player.feet = topY;
      player.vy = 0;
      player.grounded = true;
      player.climbing = null;
      player.ladderLock = 0.2;
      player.jumpsLeft = 2;
    } else if (player.feet >= botY) {
      player.feet = botY;
      player.vy = 0;
      player.grounded = true;
      player.climbing = null;
      player.ladderLock = 0.2;
      player.jumpsLeft = 2;
    }

    player.anim = 'climb';
    player.face = 1;
    const climbedDist = Math.abs(player.feet - prevFeet);
    if (climbedDist > 0.2) {
      player.animTime += climbedDist / 52;
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) {
        player.stepTimer = 0.24;
        audio.playClimbStep();
      }
    }
    return;
  }

  // Attacks (Sword K/Z/LeftClick, Spell F/J/X/RightClick)
  if (!player.defending && player.hurtTimer <= 0 && player.attackTimer <= 0 && player.attackCooldown <= 0) {
    const wantSword = mouseSword || isDown('KeyK', 'KeyZ') || wasJustPressed('KeyK', 'KeyZ');
    const wantSpell = mouseSpell || isDown('KeyF', 'KeyJ', 'KeyX') || wasJustPressed('KeyF', 'KeyJ', 'KeyX');
    if (wantSword) {
      player.attackType = 'sword';
      player.attackTimer = 0.28 * styleCfg.cooldownMult;
      player.attackCooldown = 0.26 * styleCfg.cooldownMult;
      player.swordHitIds.clear();
      player.anim = 'sword';
      player.animTime = 0;
      slashArcs.push({
        x: player.x + player.face * 55,
        y: player.feet - player.h * 0.52,
        face: player.face,
        age: 0,
        dur: 0.22,
        color: styleCfg.accent
      });
      audio.playSword();
    } else if (wantSpell) {
      const sp = SPELLS[SPELL_ORDER[spellIndex]];
      player.attackType = sp.key;
      player.attackTimer = 0.24 * styleCfg.cooldownMult;
      player.attackCooldown = sp.cooldown * styleCfg.cooldownMult;
      player.anim = sp.anim;
      player.animTime = 0;
      spawnPlayerProjectile(sp);
    }
  }

  // Ongoing melee hitbox during sword swing
  if (player.attackTimer > 0) {
    player.attackTimer -= dt;
    if (player.attackType === 'sword') {
      const reachBox = {
        x: player.x + player.face * 64,
        feet: player.feet,
        w: 175,
        h: player.h
      };
      for (const e of enemies) {
        if (!e.alive || player.swordHitIds.has(e.id)) continue;
        if (overlap(reachBox, e)) {
          player.swordHitIds.add(e.id);
          damageEnemy(e, 2, player.face, 'sword');
        }
      }
    }
  }

  // Horizontal movement with smooth acceleration & braking
  if (player.hurtTimer <= 0 && !player.defending) {
    const moveSpd = walkingSlow ? player.walkSpeed : player.speed;
    const targetVx = moveDir * moveSpd;
    const rate = moveDir !== 0
      ? (player.grounded ? 2800 : 1900)
      : (player.grounded ? 3200 : 900);
    if (player.vx < targetVx) {
      player.vx = Math.min(targetVx, player.vx + rate * dt);
    } else if (player.vx > targetVx) {
      player.vx = Math.max(targetVx, player.vx - rate * dt);
    }
    if (moveDir !== 0) player.face = moveDir;
  }

  // Jump / Double Jump (Space / W / ArrowUp when not climbing)
  if (!player.defending && wasJustPressed('Space', 'KeyW', 'ArrowUp')) {
    if (player.grounded) {
      player.vy = -player.jumpForce;
      player.grounded = false;
      player.jumpsLeft = 1;
      audio.playJump();
      spawnParticles(player.x, player.feet, '#cbd5e1', 5, 110);
    } else if (player.jumpsLeft > 0) {
      player.vy = -player.doubleJumpForce;
      player.jumpsLeft = 0;
      audio.playDoubleJump();
      spawnParticles(player.x, player.feet, styleCfg.accent, 8, 160);
    }
  }

  const wasGrounded = player.grounded;
  const prevVy = player.vy;
  integrate(player, dt, level);
  if (player.grounded) {
    player.jumpsLeft = 2;
    if (!wasGrounded && prevVy > 220) {
      audio.playLand();
      spawnParticles(player.x, player.feet - 2, 'rgba(203, 213, 225, 0.7)', 6, 130);
    }
  }

  // Choose Animation (speed-synced walk & run cadence)
  let nextAnim = 'idle';
  if (player.hurtTimer > 0) {
    nextAnim = 'hurt';
  } else if (player.attackTimer > 0) {
    nextAnim = player.attackType === 'sword' ? 'sword' : SPELLS[player.attackType].anim;
  } else if (player.defending) {
    nextAnim = 'defend';
  } else if (!player.grounded) {
    nextAnim = player.vy < 0 ? 'jump' : 'fall';
  } else if (Math.abs(player.vx) > 25) {
    nextAnim = Math.abs(player.vx) > 210 ? 'run' : 'walk';
  }

  // Footstep dust puffs & soft step audio while moving on ground
  if (player.grounded && (nextAnim === 'run' || nextAnim === 'walk')) {
    const isRun = nextAnim === 'run';
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      player.stepTimer = isRun ? 0.24 : 0.38;
      audio.playStep(isRun);
      particles.push({
        x: player.x - player.face * 14,
        y: player.feet - 4,
        vx: -player.face * (isRun ? 85 : 40) + (Math.random() - 0.5) * 30,
        vy: -(25 + Math.random() * 35),
        r: isRun ? 4.5 : 3,
        color: 'rgba(203, 213, 225, 0.42)',
        age: 0,
        dur: 0.28
      });
    }
  } else {
    player.stepTimer = Math.min(player.stepTimer, 0.08);
  }

  if (player.anim !== nextAnim) {
    player.anim = nextAnim;
    player.animTime = 0;
  } else if (nextAnim === 'run' || nextAnim === 'walk') {
    const refSpd = nextAnim === 'run' ? player.speed : player.walkSpeed;
    const rate = Math.max(0.65, Math.abs(player.vx) / Math.max(1, refSpd));
    player.animTime += dt * rate;
  } else {
    player.animTime += dt;
  }

  const targetTilt = (player.grounded && Math.abs(player.vx) > 25 && player.attackTimer <= 0 && !player.defending)
    ? Math.min(0.055, (Math.abs(player.vx) / Math.max(1, player.speed)) * 0.048)
    : 0;
  player.visualTilt += (targetTilt - player.visualTilt) * Math.min(1, 14 * dt);
}

function triggerDefendPush() {
  audio.playDefendPush();
  screenShake = 0.25;
  impacts.push({
    x: player.x,
    y: player.feet - player.h * 0.5,
    age: 0,
    dur: 0.35,
    ringColor: '#38bdf8',
    sparkColor: '#e0f2fe',
    scale: 2.2
  });
  spawnParticles(player.x, player.feet - player.h * 0.5, '#38bdf8', 18, 320);

  let pushed = 0;
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = e.x - player.x;
    const dy = Math.abs(e.feet - player.feet);
    if (Math.abs(dx) <= 230 && dy <= 115) {
      const dir = dx >= 0 ? 1 : -1;
      e.vx = dir * 680;
      e.stunTimer = 0.75;
      damageEnemy(e, 1, dir, 'push');
      pushed++;
    }
  }
  if (pushed > 0) {
    addFloatingText(player.x, player.feet - player.h - 24, 'SHIELD BURST!', '#38bdf8');
  }
}

function spawnPlayerProjectile(sp) {
  const dmg = sp.damage + (sp.key === 'arcane' ? styleCfg.arcaneDamageBonus : 0);
  const slowDur = sp.slowDuration > 0 ? sp.slowDuration + styleCfg.iceSlowBonus : 0;

  if (sp.key === 'arcane') audio.playArcane();
  else if (sp.key === 'ice') audio.playIce();
  else audio.playDagger();

  projectiles.push(createProjectile(sp, player, dmg, slowDur));
}

function updateProjectiles(dt) {
  for (const p of projectiles) {
    if (p.dead) continue;
    const step = p.speed * dt;
    p.x += p.dir * step;
    p.traveled += step;

    if (Math.random() < 0.5) {
      particles.push({
        x: p.x - p.dir * 16,
        y: p.y + (Math.random() - 0.5) * 14,
        vx: -p.dir * 60,
        vy: (Math.random() - 0.5) * 30,
        r: 3 + Math.random() * 2,
        color: p.color,
        age: 0,
        dur: 0.22
      });
    }

    if (p.traveled >= p.maxRange || p.x < 0 || p.x > level.width) {
      p.dead = true;
      continue;
    }

    const pBox = { x: p.x, feet: p.y + p.size * 0.35, w: p.size * 0.65, h: p.size * 0.65 };
    for (const e of enemies) {
      if (!e.alive) continue;
      if (overlap(pBox, e)) {
        p.dead = true;
        impacts.push({
          x: p.x,
          y: p.y,
          age: 0,
          dur: 0.26,
          ringColor: p.ringColor,
          sparkColor: p.sparkColor,
          scale: 1
        });
        damageEnemy(e, p.damage, p.dir, p.type, p.slowDuration);
        break;
      }
    }
  }
  projectiles = projectiles.filter((p) => !p.dead);
}

function updateEnemies(dt) {
  for (const e of enemies) {
    if (!e.alive) {
      e.anim = 'die';
      const dieDur = (assets.orc.die?.length || 4) / ANIMATION_FPS.die;
      e.animTime = Math.min(dieDur, e.animTime + dt);
      e.vx *= Math.max(0, 1 - 8 * dt);
      integrate(e, dt, level);
      continue;
    }

    e.flashTimer = Math.max(0, e.flashTimer - dt);
    e.hurtTimer = Math.max(0, e.hurtTimer - dt);
    e.stunTimer = Math.max(0, e.stunTimer - dt);
    e.slowTimer = Math.max(0, e.slowTimer - dt);
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    const speedMult = e.slowTimer > 0 ? 0.4 : 1.0;

    if (e.hurtTimer > 0 || e.stunTimer > 0) {
      e.vx *= Math.max(0, 1 - 6 * dt);
      integrate(e, dt, level);
      e.anim = 'hurt';
      e.animTime += dt;
      continue;
    }

    const dx = player.x - e.x;
    const dy = Math.abs(player.feet - e.feet);
    const sameLevel = dy < 95;
    const aggroRange = e.isBoss ? 520 : 340;
    const swingRange = e.isBoss ? 125 : 95;

    if (e.attackTimer > 0) {
      e.attackTimer -= dt;
      e.vx = 0;
      if (!e.didSwingHit && e.attackTimer <= 0.16) {
        e.didSwingHit = true;
        const swingBox = {
          x: e.x + e.face * (e.w * 0.6),
          feet: e.feet,
          w: e.w * 1.15,
          h: e.h * 0.9
        };
        if (player.alive && overlap(swingBox, player)) {
          damagePlayer(e.damage, e.x);
        }
      }
      e.anim = 'attack';
      e.animTime += dt;
      integrate(e, dt, level);
      continue;
    }

    if (player.alive && sameLevel && Math.abs(dx) <= swingRange && e.attackCooldown <= 0) {
      e.face = dx >= 0 ? 1 : -1;
      e.attackTimer = 0.42;
      e.attackCooldown = e.isBoss ? 1.0 : 1.25;
      e.didSwingHit = false;
      e.anim = 'attack';
      e.animTime = 0;
      e.vx = 0;
    } else if (player.alive && sameLevel && Math.abs(dx) <= aggroRange) {
      e.face = dx >= 0 ? 1 : -1;
      const chaseSpeed = e.baseSpeed * 1.35 * speedMult;
      const nextX = e.x + e.face * chaseSpeed * dt;
      if (nextX >= e.patrolMin && nextX <= e.patrolMax && hasGroundAhead(e, nextX, level)) {
        e.vx = e.face * chaseSpeed;
        e.anim = 'run';
      } else {
        e.vx = 0;
        e.anim = 'idle';
      }
    } else {
      // Patrol
      const patSpeed = e.baseSpeed * speedMult;
      const nextX = e.x + e.face * patSpeed * dt;
      if (nextX < e.patrolMin || nextX > e.patrolMax || !hasGroundAhead(e, nextX, level)) {
        e.face *= -1;
      }
      e.vx = e.face * patSpeed;
      e.anim = 'walk';
    }

    e.animTime += dt * speedMult;
    integrate(e, dt, level);

    // Player stomp vs body contact
    if (player.alive && overlap(player, e)) {
      const stomping = player.vy > 120 && player.feet - player.vy * dt <= e.feet - e.h * 0.55;
      if (stomping) {
        player.vy = -660;
        player.jumpsLeft = 1;
        audio.playJump();
        damageEnemy(e, e.stompDamage, player.x < e.x ? 1 : -1, 'stomp');
      } else {
        damagePlayer(e.damage, e.x);
      }
    }
  }
}

function updateItemsAndExit(dt) {
  exitWarnCooldown = Math.max(0, exitWarnCooldown - dt);

  // Coins
  for (const c of coins) {
    if (c.taken) continue;
    const dx = player.x - c.x;
    const dy = (player.feet - player.h * 0.5) - c.y;
    if (dx * dx + dy * dy <= (c.r + player.w * 0.45) ** 2) {
      c.taken = true;
      coinsCollected++;
      score += c.value;
      audio.playCoin();
      spawnParticles(c.x, c.y, '#fbbf24', 8, 150);
      addFloatingText(c.x, c.y - 16, `+${c.value}`, '#fbbf24');
      if (totalCoins > 0 && coinsCollected === totalCoins) {
        audio.playPortalUnlock();
        screenShake = 0.14;
        spawnParticles(player.x, player.feet - player.h * 0.6, '#38bdf8', 18, 240);
        addFloatingText(player.x, player.feet - player.h - 46, 'ALL COINS! PORTAL UNLOCKED!', '#fde047');
      }
      updateHUD();
    }
  }

  // Health Potion
  if (potion && !potion.taken) {
    const pBox = { x: potion.x, feet: potion.feet, w: potion.size, h: potion.size * 1.2 };
    if (overlap(player, pBox)) {
      potion.taken = true;
      if (potion.raiseMax) {
        player.maxHealth += potion.hearts;
      }
      player.health = Math.min(player.maxHealth, player.health + potion.hearts);
      player.healGlow = 1.2;
      audio.playPotion();
      spawnParticles(potion.x, potion.feet - 28, '#fb7185', 14, 200);
      addFloatingText(player.x, player.feet - player.h - 24, `+${potion.hearts} MAX HP!`, '#fb7185');
      updateHUD();
    }
  }

  // Exit Gate (requires all coins collected)
  if (player.alive) {
    const ex = level.exit;
    const exitBox = { x: ex.x + ex.w / 2, feet: ex.y + ex.h, w: ex.w * 0.72, h: ex.h * 0.88 };
    if (overlap(player, exitBox)) {
      const unlocked = totalCoins === 0 || coinsCollected >= totalCoins;
      if (unlocked) {
        audio.playLevelClear();
        if (levelIndex + 1 < levels.length) {
          maxUnlockedLevel = Math.max(maxUnlockedLevel, levelIndex + 1);
          updateArenaNavUI(levelIndex);
          state = 'levelclear';
          showOverlay('levelclear');
        } else {
          state = 'victory';
          showOverlay('victory');
        }
      } else if (exitWarnCooldown <= 0) {
        exitWarnCooldown = 1.4;
        audio.playLocked();
        spawnParticles(ex.x + ex.w / 2, ex.y + ex.h * 0.55, '#fbbf24', 10, 150);
        addFloatingText(ex.x + ex.w / 2, ex.y - 44, `Collect all coins! (${totalCoins - coinsCollected} left)`, '#fbbf24');
      }
    }
  }
}

function updateEffects(dt) {
  for (const fx of impacts) fx.age += dt;
  impacts = impacts.filter((fx) => fx.age < fx.dur);

  for (const pt of particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 420 * dt;
  }
  particles = particles.filter((pt) => pt.age < pt.dur);

  for (const ft of floatingTexts) {
    ft.age += dt;
    ft.y -= 42 * dt;
  }
  floatingTexts = floatingTexts.filter((ft) => ft.age < ft.dur);

  for (const sa of slashArcs) sa.age += dt;
  slashArcs = slashArcs.filter((sa) => sa.age < sa.dur);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (screenShake > 0) {
    const mag = screenShake * 24;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  ctx.translate(-Math.round(cameraX), 0);

  // 1. Background (seamless side-scrolling)
  drawScrollingBackground(ctx, assets.backgrounds[level.backgroundKey], level, cameraX);

  // 1b. Soft ambient 2.5D atmospheric particles
  drawAmbientParticles(ctx, ambientParticles, level, cameraX, elapsed);

  // 2. Extra Styled Platforms (non-painted)
  for (const pf of level.platforms) {
    if (!pf.painted) drawStyledPlatform(ctx, pf, level.theme);
  }

  // 3. Ladders
  for (const lad of level.ladders) {
    drawLadder(ctx, lad, level.theme);
  }

  // 4. Exit Portal
  drawExitPortal(ctx, level.exit, {
    theme: level.theme,
    elapsed,
    coinsCollected,
    totalCoins,
    isFinal: levelIndex + 1 >= levels.length
  });

  // 5. Coins & Health Potion
  drawCoins(ctx, coins, elapsed);
  drawPotion(ctx, potion, assets.potions.health, elapsed);

  // 6. Enemies (corpses first, living on top)
  const enemySprites = assets[level.enemySprite] || assets.orc;
  for (const e of enemies) {
    if (!e.alive) drawEnemy(ctx, e, enemySprites, assets.canvas);
  }
  for (const e of enemies) {
    if (e.alive) drawEnemy(ctx, e, enemySprites, assets.canvas);
  }

  // 7. Player
  drawPlayerEntity();

  // 8. Projectiles, Slash Arcs, Impacts, Particles, Floating Text
  drawProjectiles(ctx, projectiles, assets.projectiles);
  drawSlashArcs(ctx, slashArcs);
  drawImpacts(ctx, impacts);
  drawParticles(ctx, particles);
  drawFloatingTexts(ctx, floatingTexts);

  ctx.restore();
}

function drawPlayerEntity() {
  // Ground shadow only when not climbing mid-air on a ladder
  if (!player.climbing) {
    drawGroundShadow(ctx, player.x, player.feet, player.w * 0.9);
  }

  if (player.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0 && player.alive) {
    return; // blink during invulnerability
  }

  const aura = player.healGlow > 0
    ? '#fb7185'
    : player.defending
    ? '#38bdf8'
    : null;

  const strideBob = (!player.climbing && player.grounded && player.anim === 'run')
    ? -Math.abs(Math.sin(player.animTime * Math.PI * 3.5)) * 4.5
    : (!player.climbing && player.grounded && player.anim === 'walk')
    ? -Math.abs(Math.sin(player.animTime * Math.PI * 2.5)) * 2.2
    : 0;

  drawActor(ctx, activeHeroSprites, player, player.drawBodyH, assets.canvas, {
    loop: player.alive,
    auraColor: aura,
    offsetY: strideBob,
    tiltRad: player.visualTilt || 0
  });

  // Shield aura bubble while defending
  if (player.defending) {
    const charge = Math.min(1, player.defendHold / 1.2);
    ctx.save();
    ctx.strokeStyle = charge > 0.75 ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 3 + charge * 4;
    ctx.globalAlpha = 0.55 + charge * 0.35;
    ctx.beginPath();
    ctx.arc(player.x, player.feet - player.h * 0.52, 68 + charge * 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Start Game
// ---------------------------------------------------------------------------
spawnLevel(levelIndex, false);
showOverlay('ready');

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  render();
  mouseSword = false;
  mouseSpell = false;
  endInputFrame();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
