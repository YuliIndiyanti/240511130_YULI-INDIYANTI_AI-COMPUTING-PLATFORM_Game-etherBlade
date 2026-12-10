// levels/cave.js
// Level 2: Crystal Cave (3840x1080 side-scrolling)
import ASSETS from './cave.assets.js?v=1';

export default {
  id: 2,
  name: 'Crystal Cave',
  shortName: 'Cave',
  theme: 'cave',
  width: 3840,
  height: 1080,
  groundY: 990,
  ...ASSETS,
  description: 'Collect ALL crystal coins to unlock the Exit Gate, clash with the Abyssal Crystal Knight, and advance!',
  player: {
    x: 110,
    feet: 990,
    w: 76,
    h: 170,
    drawBodyH: 192,
    speed: 365,
    walkSpeed: 170,
    jump: 980,
    doubleJump: 900,
    maxHealth: 5
  },
  enemy: {
    w: 76,
    h: 144,
    drawBodyH: 158,
    hp: 4,
    damage: 1,
    speed: 120,
    score: 150
  },
  enemySettings: {
    groundEnemies: 4,
    enemiesPerPlatform: 1,
    edgePadding: 34,
    groundSpeed: 140
  },
  boss: {
    enabled: true,
    name: 'Abyssal Crystal Knight',
    platform: 7,
    scale: 1.48,
    hp: 14,
    damage: 2,
    speed: 105,
    stompDamage: 2,
    score: 1500
  },
  potion: {
    enabled: true,
    platform: 7,
    hearts: 1,
    raiseMax: true,
    size: 52
  },
  coinSettings: {
    coinsPerPlatform: 2,
    groundCoins: 8,
    heightAbovePlatform: 54,
    coinValue: 35
  },
  exit: { x: 3210, y: 778, w: 162, h: 212 },
  platforms: [
    // Index 0: Main crystal-cavern stone floor (painted in cave.jpg, tiled seamlessly)
    { x: 0, y: 990, w: 3840, isGround: true, painted: true },
    // Index 1..5: Zone 1 ascending staircase floating obsidian crystal platforms
    { x: 90, y: 755, w: 330, painted: true },
    { x: 407, y: 613, w: 330, painted: true },
    { x: 743, y: 482, w: 330, painted: true },
    { x: 1101, y: 345, w: 343, painted: true },
    { x: 1404, y: 551, w: 334, painted: true },
    // Index 6..10: Zone 2 mirrored painted floating crystal platforms (1920..3840)
    { x: 2102, y: 551, w: 334, painted: true },
    { x: 2396, y: 345, w: 343, painted: true },
    { x: 2767, y: 482, w: 330, painted: true },
    { x: 3103, y: 613, w: 330, painted: true },
    { x: 3420, y: 755, w: 330, painted: true }
  ],
  ladders: []
};
