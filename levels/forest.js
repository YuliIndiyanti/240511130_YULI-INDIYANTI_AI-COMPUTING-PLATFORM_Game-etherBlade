// levels/forest.js
// Level 1: Dark Fantasy Forest (3840x1080 side-scrolling)
import ASSETS from './forest.assets.js?v=1';

export default {
  id: 1,
  name: 'Dark Fantasy Forest',
  shortName: 'Forest',
  theme: 'forest',
  width: 3840,
  height: 1080,
  groundY: 986,
  ...ASSETS,
  description: 'Collect ALL coins to unlock the Exit Gate, battle the Shadow Vanguard, and advance!',
  player: {
    x: 120,
    feet: 986,
    w: 76,
    h: 170,
    drawBodyH: 192,
    speed: 360,
    walkSpeed: 170,
    jump: 960,
    doubleJump: 880,
    maxHealth: 5
  },
  enemy: {
    w: 76,
    h: 144,
    drawBodyH: 158,
    hp: 3,
    damage: 1,
    speed: 105,
    score: 120
  },
  enemySettings: {
    groundEnemies: 4,
    enemiesPerPlatform: 1,
    edgePadding: 30,
    groundSpeed: 125
  },
  boss: {
    enabled: true,
    name: 'Shadow Vanguard',
    platform: 7,
    scale: 1.45,
    hp: 10,
    damage: 2,
    speed: 95,
    stompDamage: 2,
    score: 1000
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
    coinValue: 25
  },
  exit: { x: 3210, y: 774, w: 162, h: 212 },
  platforms: [
    // Index 0: Main cobblestone ground (painted in forest.jpg, tiled seamlessly)
    { x: 0, y: 986, w: 3840, isGround: true, painted: true },
    // Index 1..5: Zone 1 ascending staircase floating mossy platforms
    { x: 76, y: 752, w: 360, painted: true },
    { x: 406, y: 612, w: 334, painted: true },
    { x: 735, y: 477, w: 360, painted: true },
    { x: 1092, y: 338, w: 341, painted: true },
    { x: 1400, y: 548, w: 365, painted: true },
    // Index 6..10: Zone 2 mirrored painted floating platforms (1920..3840)
    { x: 2075, y: 548, w: 365, painted: true },
    { x: 2407, y: 338, w: 341, painted: true },
    { x: 2745, y: 477, w: 360, painted: true },
    { x: 3100, y: 612, w: 334, painted: true },
    { x: 3404, y: 752, w: 360, painted: true }
  ],
  ladders: []
};
