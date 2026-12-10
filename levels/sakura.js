// levels/sakura.js
// Level 4: Enchanted Sakura Shrine (3840x1080 side-scrolling)
import ASSETS from './sakura.assets.js?v=1';

export default {
  id: 4,
  name: 'Enchanted Sakura Shrine',
  shortName: 'Sakura',
  theme: 'sakura',
  width: 3840,
  height: 1080,
  groundY: 992,
  ...ASSETS,
  description: 'Leap across the twilight sakura terraces, gather ALL coins to unseal the Shrine Gate, and defeat the Blossom Ronin!',
  player: {
    x: 130,
    feet: 992,
    w: 76,
    h: 170,
    drawBodyH: 192,
    speed: 370,
    walkSpeed: 170,
    jump: 960,
    doubleJump: 900,
    maxHealth: 5
  },
  enemy: {
    w: 76,
    h: 144,
    drawBodyH: 158,
    hp: 5,
    damage: 1,
    speed: 130,
    score: 210
  },
  enemySettings: {
    groundEnemies: 4,
    enemiesPerPlatform: 1,
    edgePadding: 32,
    groundSpeed: 150
  },
  boss: {
    enabled: true,
    name: 'Crimson Blossom Ronin',
    platform: 7,
    scale: 1.54,
    hp: 22,
    damage: 2,
    speed: 115,
    stompDamage: 2,
    score: 2500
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
    coinValue: 55
  },
  exit: { x: 3210, y: 780, w: 162, h: 212 },
  platforms: [
    // Index 0: Main sakura stone floor (painted in sakura.jpg, tiled seamlessly)
    { x: 0, y: 992, w: 3840, isGround: true, painted: true },
    // Index 1..5: Zone 1 ascending staircase floating sakura platforms
    { x: 96, y: 760, w: 334, painted: true },
    { x: 412, y: 618, w: 325, painted: true },
    { x: 750, y: 482, w: 327, painted: true },
    { x: 1082, y: 345, w: 348, painted: true },
    { x: 1414, y: 569, w: 327, painted: true },
    // Index 6..10: Zone 2 mirrored painted floating platforms (1920..3840)
    { x: 2099, y: 569, w: 327, painted: true },
    { x: 2410, y: 345, w: 348, painted: true },
    { x: 2763, y: 482, w: 327, painted: true },
    { x: 3103, y: 618, w: 325, painted: true },
    { x: 3410, y: 760, w: 334, painted: true }
  ],
  ladders: []
};
