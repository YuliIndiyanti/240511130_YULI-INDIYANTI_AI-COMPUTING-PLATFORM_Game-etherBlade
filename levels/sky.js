// levels/sky.js
// Level 5: Celestial Sky Sanctum (3840x1080 side-scrolling)
import ASSETS from './sky.assets.js?v=1';

export default {
  id: 5,
  name: 'Celestial Sky Sanctum',
  shortName: 'Sky',
  theme: 'sky',
  width: 3840,
  height: 1080,
  groundY: 984,
  ...ASSETS,
  description: 'Ascend the sunlit marble sanctum above the clouds, collect ALL coins, and conquer the Astral Sovereign!',
  player: {
    x: 130,
    feet: 984,
    w: 76,
    h: 170,
    drawBodyH: 192,
    speed: 375,
    walkSpeed: 170,
    jump: 960,
    doubleJump: 900,
    climbSpeed: 225,
    maxHealth: 5
  },
  enemy: {
    w: 76,
    h: 144,
    drawBodyH: 158,
    hp: 5,
    damage: 1,
    speed: 135,
    score: 240
  },
  enemySettings: {
    groundEnemies: 5,
    enemiesPerPlatform: 1,
    edgePadding: 32,
    groundSpeed: 155
  },
  boss: {
    enabled: true,
    name: 'Astral Eclipse Sovereign',
    platform: 7,
    scale: 1.58,
    hp: 26,
    damage: 2,
    speed: 120,
    stompDamage: 2,
    score: 3500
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
    coinValue: 65
  },
  exit: { x: 3210, y: 772, w: 162, h: 212 },
  platforms: [
    // Index 0: Main celestial marble floor (painted in sky.jpg, tiled seamlessly)
    { x: 0, y: 984, w: 3840, isGround: true, painted: true },
    // Index 1..5: Zone 1 ascending staircase floating marble platforms
    { x: 94, y: 753, w: 326, painted: true },
    { x: 412, y: 611, w: 323, painted: true },
    { x: 747, y: 474, w: 330, painted: true },
    { x: 1090, y: 334, w: 321, painted: true },
    { x: 1409, y: 542, w: 323, painted: true },
    // Index 6..10: Zone 2 mirrored painted floating platforms (1920..3840)
    { x: 2108, y: 542, w: 323, painted: true },
    { x: 2429, y: 334, w: 321, painted: true },
    { x: 2763, y: 474, w: 330, painted: true },
    { x: 3105, y: 611, w: 323, painted: true },
    { x: 3420, y: 753, w: 326, painted: true }
  ],
  ladders: [
    { x: 1541, y: 542, w: 58, h: 442 },
    { x: 2240, y: 542, w: 58, h: 442 }
  ]
};
