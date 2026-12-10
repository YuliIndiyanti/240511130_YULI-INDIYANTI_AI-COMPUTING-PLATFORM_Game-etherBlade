// js/heroSelect.js
// Start screen style selection with stat bars; remembers last pick in localStorage.

const STORAGE_KEY = 'shadowArenaStyle';

export function chooseStyle(styles, onSelectSfx = null, defaultKey = null) {
  const root = document.getElementById('hero-select');
  const grid = document.getElementById('hero-grid');
  const playButton = document.getElementById('hero-play');
  const keys = Object.keys(styles);

  const LEGACY_MAP = { arcane: 'kael', frost: 'lyra', shadow: 'nyx' };
  let selected = (defaultKey && styles[defaultKey]) ? defaultKey : keys[0];
  try {
    const rawSaved = localStorage.getItem(STORAGE_KEY);
    const saved = LEGACY_MAP[rawSaved] || rawSaved;
    if (saved && styles[saved]) selected = saved;
  } catch { /* ignore storage errors */ }

  return new Promise((resolve) => {
    const cards = {};
    let done = false;

    grid.innerHTML = '';
    for (const key of keys) {
      const style = styles[key];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'hero-card';
      card.style.setProperty('--card-accent', style.accent);

      const portrait = document.createElement('div');
      portrait.className = 'hero-portrait';
      const img = new Image();
      img.alt = style.label;
      img.onerror = () => img.remove();
      img.src = style.portrait;
      portrait.append(img);

      if (style.powerIcon) {
        const orbBadge = document.createElement('div');
        orbBadge.className = 'power-orb-badge';
        orbBadge.title = style.powerName || '';
        const pImg = new Image();
        pImg.alt = style.powerName || '';
        pImg.src = style.powerIcon;
        orbBadge.append(pImg);
        portrait.append(orbBadge);
      }

      const name = document.createElement('div');
      name.className = 'hero-name';
      name.textContent = style.label;

      const tag = document.createElement('div');
      tag.className = 'hero-tag';
      tag.textContent = style.tagline;

      card.append(portrait, name, tag);

      if (style.powerName && style.powerIcon) {
        const powerStrip = document.createElement('div');
        powerStrip.className = 'hero-power-strip';
        powerStrip.innerHTML =
          `<img src="${style.powerIcon}" alt="" class="strip-icon">` +
          `<span class="strip-title">${style.powerName}</span>` +
          `<span class="strip-sep">·</span>` +
          `<span class="strip-desc">${style.powerDesc || ''}</span>`;
        card.append(powerStrip);
      }

      const perk = document.createElement('div');
      perk.className = 'hero-perk';
      perk.textContent = style.perk;
      card.append(perk);

      if (style.stats) {
        const statsWrap = document.createElement('div');
        statsWrap.className = 'hero-stats';
        for (const [label, val] of [['Power', style.stats.power], ['Agility', style.stats.agility], ['Vitality', style.stats.vitality]]) {
          const row = document.createElement('div');
          row.className = 'stat-row';
          row.innerHTML = `<span>${label}</span><div class="stat-track"><div class="stat-fill" style="width:${val}%"></div></div>`;
          statsWrap.append(row);
        }
        card.append(statsWrap);
      }

      card.addEventListener('click', () => {
        select(key);
        onSelectSfx?.();
      });
      card.addEventListener('dblclick', confirm);
      grid.append(card);
      cards[key] = card;
    }

    function select(key) {
      selected = key;
      for (const k of keys) {
        cards[k].classList.toggle('selected', k === key);
      }
    }

    function move(step) {
      const i = keys.indexOf(selected);
      select(keys[(i + step + keys.length) % keys.length]);
      onSelectSfx?.();
    }

    function confirm() {
      if (done) return;
      done = true;
      onSelectSfx?.();
      document.removeEventListener('keydown', onKey, true);
      playButton.removeEventListener('click', confirm);
      try { localStorage.setItem(STORAGE_KEY, selected); } catch { /* ignore */ }
      root.classList.add('hidden');
      resolve(selected);
    }

    function onKey(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') move(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') move(1);
      else if (e.code === 'Enter' || e.code === 'Space') confirm();
      else return;
      e.preventDefault();
      e.stopPropagation();
    }

    playButton.addEventListener('click', confirm);
    document.addEventListener('keydown', onKey, true);
    select(selected);
    root.classList.remove('hidden');
  });
}
