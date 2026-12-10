// levels/dungeon.js
// Level 3: Ancient Dungeon (3840x1080 side-scrolling)
import ASSETS from './dungeon.assets.js?v=1';

export default {
  id: 3,
  name: 'Ancient Dungeon',
  shortName: 'Dungeon',
  theme: 'dungeon',
  width: 3840,
  height: 1080,
  groundY: 988,
  ...ASSETS,
  description: 'Climb the obsidian citadel, collect ALL coins to unlock the Victory Gate, and vanquish the Dreadlord!',
  player: {
    x: 130,
    feet: 988,
    w: 76,
    h: 170,
    drawBodyH: 192,
    speed: 365,
    walkSpeed: 170,
    jump: 960,
    doubleJump: 900,
    climbSpeed: 220,
    maxHealth: 5
  },
  enemy: {
    w: 76,
    h: 144,
    drawBodyH: 158,
    hp: 4,
    damage: 1,
    speed: 125,
    score: 180
  },
  enemySettings: {
    groundEnemies: 4,
    enemiesPerPlatform: 1,
    edgePadding: 34,
    groundSpeed: 145
  },
  boss: {
    enabled: true,
    name: 'Obsidian Dreadlord',
    platform: 7,
    scale: 1.52,
    hp: 18,
    damage: 2,
    speed: 110,
    stompDamage: 2,
    score: 2000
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
    coinValue: 45
  },
  exit: { x: 3210, y: 776, w: 162, h: 212 },
  platforms: [
    // Index 0: Main dungeon stone floor (painted in dungeon.jpg, tiled seamlessly)
    { x: 0, y: 988, w: 3840, isGround: true, painted: true },
    // Index 1..5: Zone 1 ascending staircase painted floating stone platforms
    { x: 86, y: 755, w: 338, painted: true },
    { x: 405, y: 614, w: 334, painted: true },
    { x: 742, y: 479, w: 338, painted: true },
    { x: 1090, y: 343, w: 338, painted: true },
    { x: 1408, y: 552, w: 342, painted: true },
    // Index 6..10: Zone 2 mirrored painted floating stone platforms (1920..3840)
    { x: 2090, y: 552, w: 342, painted: true },
    { x: 2412, y: 343, w: 338, painted: true },
    { x: 2760, y: 479, w: 338, painted: true },
    { x: 3101, y: 614, w: 334, painted: true },
    { x: 3416, y: 755, w: 338, painted: true }
  ],
  ladders: [
    { x: 1550, y: 552, w: 58, h: 436 },
    { x: 2232, y: 552, w: 58, h: 436 }
  ]
};
