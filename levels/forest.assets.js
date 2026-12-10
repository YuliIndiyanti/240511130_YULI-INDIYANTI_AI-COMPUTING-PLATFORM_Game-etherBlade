// levels/forest.assets.js
import { buildFrames } from '../js/assets.js?v=1';

const ENEMY_COUNTS = { idle: 4, walk: 8, run: 8, attack: 4, hurt: 2, die: 4 };

export default {
  backgroundKey: 'forest',
  backgroundSrc: 'assets/processed/backgrounds/forest.jpg',
  enemySprite: 'orc',
  enemyFrames: buildFrames('orc', ENEMY_COUNTS)
};
