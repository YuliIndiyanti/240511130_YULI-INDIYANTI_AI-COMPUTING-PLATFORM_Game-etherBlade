// js/styles.js
// Re-exports hero and projectile registries from per-item modules.
import kael from './heroes/kael.js?v=1';
import lyra from './heroes/lyra.js?v=1';
import nyx from './heroes/nyx.js?v=1';
export { SPELLS, SPELL_ORDER } from './projectiles.js?v=1';

export const STYLES = { kael, lyra, nyx };
