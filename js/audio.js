// js/audio.js
// Studio-grade procedural Web Audio API SFX & dark-fantasy ambient music engine.
// Zero external audio files required; initializes cleanly on first user gesture.

let ctx = null;
let masterGain = null;
let sfxGain = null;
let bgmGain = null;
let reverbSend = null;
let noiseBuffer = null;
let softClipCurve = null;

let muted = false;
let musicMuted = false;
let bgmTimer = null;
let currentTheme = null;
let bgmStep = 0;
let coinStreak = 0;
let lastCoinTime = 0;

function ensureCtx() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    // Master compressor so layered combat SFX never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;

    bgmGain = ctx.createGain();
    bgmGain.gain.value = musicMuted ? 0 : 0.24;

    // Subtle spatial echo / chamber reverb send
    const delay = ctx.createDelay(0.4);
    delay.delayTime.value = 0.13;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2200;
    const wet = ctx.createGain();
    wet.gain.value = 0.26;

    reverbSend = ctx.createGain();
    reverbSend.gain.value = 1.0;
    reverbSend.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(comp);

    sfxGain.connect(comp);
    bgmGain.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Pre-generate 1s white noise buffer
    const len = ctx.sampleRate;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Warm soft-clip waveshaper curve for punchy action-game transients
    softClipCurve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      softClipCurve[i] = Math.tanh(x * 2.2);
    }
  }

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function jitter(spread = 0.06) {
  return 1 + (Math.random() * 2 - 1) * spread;
}

function synthVoice({
  type = 'triangle',
  f0 = 440,
  f1 = f0,
  dur = 0.16,
  gain = 0.14,
  delay = 0,
  attack = 0.008,
  filterFreq = 0,
  filterEndFreq = 0,
  filterType = 'lowpass',
  filterQ = 1.8,
  drive = false,
  reverb = 0.2,
  dest = null
}) {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f0), now);
  if (f1 !== f0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
  }

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), now + Math.max(0.001, attack));
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  let node = osc;
  if (drive && softClipCurve) {
    const shaper = c.createWaveShaper();
    shaper.curve = softClipCurve;
    shaper.oversample = '2x';
    node.connect(shaper);
    node = shaper;
  }

  if (filterFreq > 0) {
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(Math.max(40, filterFreq), now);
    if (filterEndFreq > 0 && filterEndFreq !== filterFreq) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, filterEndFreq), now + dur);
    }
    flt.Q.value = filterQ;
    node.connect(flt);
    node = flt;
  }

  node.connect(g);
  g.connect(dest || sfxGain);
  if (reverb > 0 && reverbSend) {
    const r = c.createGain();
    r.gain.value = reverb;
    g.connect(r);
    r.connect(reverbSend);
  }

  osc.start(now);
  osc.stop(now + dur + 0.03);
}

function fmVoice({
  carrierType = 'sine',
  carrierF0 = 880,
  carrierF1 = carrierF0,
  modType = 'sine',
  modFreq = 1320,
  modDepth = 420,
  dur = 0.14,
  gain = 0.12,
  delay = 0,
  attack = 0.003,
  reverb = 0.25
}) {
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime + delay;

  const carrier = c.createOscillator();
  const mod = c.createOscillator();
  const modGain = c.createGain();
  const outGain = c.createGain();

  carrier.type = carrierType;
  carrier.frequency.setValueAtTime(Math.max(20, carrierF0), now);
  if (carrierF1 !== carrierF0) {
    carrier.frequency.exponentialRampToValueAtTime(Math.max(20, carrierF1), now + dur);
  }

  mod.type = modType;
  mod.frequency.setValueAtTime(Math.max(20, modFreq), now);
  modGain.gain.setValueAtTime(Math.max(1, modDepth), now);
  modGain.gain.exponentialRampToValueAtTime(0.5, now + dur);

  outGain.gain.setValueAtTime(0.0001, now);
  outGain.gain.linearRampToValueAtTime(Math.max(0.0002, gain), now + Math.max(0.001, attack));
  outGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(outGain);
  outGain.connect(sfxGain);

  if (reverb > 0 && reverbSend) {
    const r = c.createGain();
    r.gain.value = reverb;
    outGain.connect(r);
    r.connect(reverbSend);
  }

  carrier.start(now);
  mod.start(now);
  carrier.stop(now + dur + 0.03);
  mod.stop(now + dur + 0.03);
}

function noiseFX({
  dur = 0.12,
  gain = 0.14,
  f0 = 1800,
  f1 = f0,
  filterType = 'bandpass',
  Q = 1.4,
  delay = 0,
  reverb = 0.18
}) {
  const c = ensureCtx();
  if (!c || !noiseBuffer) return;
  const now = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;

  const flt = c.createBiquadFilter();
  flt.type = filterType;
  flt.Q.value = Q;
  flt.frequency.setValueAtTime(Math.max(60, f0), now);
  if (f1 !== f0) {
    flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), now + dur);
  }

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(flt);
  flt.connect(g);
  g.connect(sfxGain);
  if (reverb > 0 && reverbSend) {
    const r = c.createGain();
    r.gain.value = reverb;
    g.connect(r);
    r.connect(reverbSend);
  }

  src.start(now);
  src.stop(now + dur + 0.03);
}

// ---------------------------------------------------------------------------
// Public Controls
// ---------------------------------------------------------------------------
export function isMuted() {
  return muted;
}

export function isMusicMuted() {
  return musicMuted;
}

export function toggleMute() {
  muted = !muted;
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
  }
  return muted;
}

export function toggleMusic() {
  musicMuted = !musicMuted;
  if (bgmGain && ctx) {
    bgmGain.gain.setTargetAtTime(musicMuted ? 0 : 0.24, ctx.currentTime, 0.08);
  }
  return musicMuted;
}

// ---------------------------------------------------------------------------
// Atmospheric Dark-Fantasy BGM Sequencer
// ---------------------------------------------------------------------------
const THEME_SCALES = {
  // D minor ethereal twilight
  forest: {
    pad: [146.83, 220.0, 261.63, 329.63],
    arp: [293.66, 349.23, 440.0, 523.25, 440.0, 329.63, 349.23, 261.63],
    tempo: 640
  },
  // F# minor crystalline cavern
  cave: {
    pad: [185.0, 220.0, 277.18, 369.99],
    arp: [369.99, 440.0, 554.37, 739.99, 659.25, 554.37, 440.0, 329.63],
    tempo: 580
  },
  // C minor obsidian gothic citadel
  dungeon: {
    pad: [130.81, 196.0, 233.08, 311.13],
    arp: [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 293.66, 233.08],
    tempo: 520
  },
  // D Phrygian fiery volcanic caldera
  volcano: {
    pad: [146.83, 155.56, 220.0, 293.66],
    arp: [293.66, 311.13, 392.0, 440.0, 466.16, 440.0, 311.13, 293.66],
    tempo: 500
  },
  // A Hirajoshi twilight sakura shrine
  sakura: {
    pad: [220.0, 246.94, 261.63, 329.63],
    arp: [440.0, 493.88, 523.25, 659.25, 698.46, 659.25, 523.25, 493.88],
    tempo: 620
  },
  // F Lydian celestial sky sanctum
  sky: {
    pad: [174.61, 220.0, 261.63, 349.23],
    arp: [349.23, 440.0, 493.88, 523.25, 659.25, 523.25, 493.88, 440.0],
    tempo: 600
  }
};

export function startBgm(theme = 'forest') {
  if (currentTheme === theme && bgmTimer) return;
  stopBgm();
  currentTheme = theme;
  bgmStep = 0;
  const spec = THEME_SCALES[theme] || THEME_SCALES.forest;

  const tick = () => {
    if (muted || musicMuted || !ctx || ctx.state !== 'running') return;
    // Soft harmonic pad every 8 steps
    if (bgmStep % 8 === 0) {
      const root = spec.pad[(bgmStep / 8) % spec.pad.length];
      synthVoice({
        type: 'sine', f0: root * 0.5, f1: root * 0.5, dur: (spec.tempo * 7.8) / 1000,
        gain: 0.14, attack: 0.45, reverb: 0.45, dest: bgmGain
      });
      synthVoice({
        type: 'triangle', f0: root, f1: root * 1.003, dur: (spec.tempo * 7.5) / 1000,
        gain: 0.08, attack: 0.55, filterFreq: 900, reverb: 0.5, dest: bgmGain
      });
    }
    // Haunting crystal/harp pluck
    const note = spec.arp[bgmStep % spec.arp.length];
    if (bgmStep % 2 === 0 || Math.random() < 0.55) {
      synthVoice({
        type: theme === 'cave' ? 'sine' : 'triangle',
        f0: note,
        f1: note,
        dur: 0.85,
        gain: 0.075,
        attack: 0.015,
        filterFreq: theme === 'dungeon' ? 1400 : 2400,
        reverb: 0.65,
        dest: bgmGain
      });
    }
    bgmStep++;
  };

  bgmTimer = setInterval(tick, spec.tempo);
}

export function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  currentTheme = null;
}

// ---------------------------------------------------------------------------
// High-Impact Combat & World SFX
// ---------------------------------------------------------------------------
export function playUIClick() {
  synthVoice({ type: 'sine', f0: 760, f1: 1120, dur: 0.06, gain: 0.09, reverb: 0.25 });
}

export function playSpellSwitch() {
  synthVoice({ type: 'triangle', f0: 520, f1: 780, dur: 0.08, gain: 0.1, reverb: 0.3 });
  synthVoice({ type: 'sine', f0: 1040, f1: 1320, dur: 0.09, gain: 0.07, delay: 0.03, reverb: 0.35 });
}

export function playJump() {
  noiseFX({ dur: 0.09, gain: 0.07, f0: 420, f1: 1200, filterType: 'bandpass', reverb: 0.1 });
  synthVoice({ type: 'triangle', f0: 190, f1: 420, dur: 0.13, gain: 0.12, reverb: 0.15 });
}

export function playStep(running = true) {
  const jitter = 0.92 + Math.random() * 0.16;
  const g = running ? 0.055 : 0.038;
  noiseFX({ dur: 0.045, gain: g, f0: 380 * jitter, f1: 180 * jitter, filterType: 'lowpass', reverb: 0.08 });
  synthVoice({ type: 'sine', f0: 115 * jitter, f1: 58, dur: 0.045, gain: g * 0.85, reverb: 0.05 });
}

export function playLand() {
  noiseFX({ dur: 0.09, gain: 0.1, f0: 320, f1: 110, filterType: 'lowpass', reverb: 0.14 });
  synthVoice({ type: 'sine', f0: 110, f1: 45, dur: 0.09, gain: 0.12, reverb: 0.1 });
}

export function playClimbStep() {
  const jitter = 0.94 + Math.random() * 0.12;
  noiseFX({ dur: 0.04, gain: 0.045, f0: 1400 * jitter, f1: 800, filterType: 'bandpass', Q: 2.2, reverb: 0.18 });
  synthVoice({ type: 'triangle', f0: 360 * jitter, f1: 240, dur: 0.05, gain: 0.045, reverb: 0.15 });
}

export function playDoubleJump() {
  noiseFX({ dur: 0.11, gain: 0.08, f0: 750, f1: 2400, filterType: 'bandpass', reverb: 0.22 });
  synthVoice({ type: 'sine', f0: 360, f1: 720, dur: 0.14, gain: 0.11, reverb: 0.28 });
  synthVoice({ type: 'triangle', f0: 540, f1: 960, dur: 0.12, gain: 0.07, delay: 0.035, reverb: 0.32 });
}

export function playSword() {
  const j = jitter(0.06);
  // Heavy twin-blade / runeblade steel cleave + resonant metallic shimmer
  noiseFX({ dur: 0.15, gain: 0.26, f0: 4200 * j, f1: 520, filterType: 'bandpass', Q: 1.1, reverb: 0.22 });
  synthVoice({ type: 'sawtooth', f0: 520 * j, f1: 115, dur: 0.13, gain: 0.13, attack: 0.003, filterFreq: 2400, filterEndFreq: 420, filterQ: 3.2, drive: true, reverb: 0.2 });
  fmVoice({ carrierF0: 2350 * j, carrierF1: 1520 * j, modFreq: 3410 * j, modDepth: 480, dur: 0.115, gain: 0.09, delay: 0.01, reverb: 0.35 });
}

export function playArcane() {
  const j = jitter(0.05);
  // AAA Plasma / Arcane Energy Cannon: sub punch + resonant swept sawtooth + spark + FM harmonic tail
  synthVoice({ type: 'sine', f0: 185 * j, f1: 44, dur: 0.115, gain: 0.34, attack: 0.002, reverb: 0.18 });
  synthVoice({ type: 'sawtooth', f0: 820 * j, f1: 175 * j, dur: 0.21, gain: 0.18, attack: 0.004, filterFreq: 5200, filterEndFreq: 380, filterQ: 4.5, drive: true, reverb: 0.42 });
  noiseFX({ dur: 0.048, gain: 0.24, f0: 5800 * j, f1: 1500, filterType: 'bandpass', Q: 1.3, reverb: 0.25 });
  fmVoice({ carrierF0: 1180 * j, carrierF1: 760 * j, modFreq: 1770 * j, modDepth: 520, dur: 0.18, gain: 0.1, delay: 0.02, reverb: 0.55 });
}

export function playIce() {
  const j = jitter(0.05);
  // AAA Crystalline Ice-Lance Blast: crisp frosty thump + glacial rush + FM ice chime + shard pings
  synthVoice({ type: 'sine', f0: 160 * j, f1: 55, dur: 0.085, gain: 0.24, attack: 0.002, reverb: 0.16 });
  noiseFX({ dur: 0.165, gain: 0.16, f0: 6400 * j, f1: 2100, filterType: 'highpass', reverb: 0.42 });
  fmVoice({ carrierF0: 2450 * j, carrierF1: 1650 * j, modFreq: 3820 * j, modDepth: 880, dur: 0.145, gain: 0.13, attack: 0.002, reverb: 0.5 });
  synthVoice({ type: 'sine', f0: 3135 * j, f1: 2800 * j, dur: 0.12, gain: 0.075, delay: 0.018, attack: 0.002, reverb: 0.6 });
  synthVoice({ type: 'triangle', f0: 4186 * j, f1: 3520 * j, dur: 0.11, gain: 0.055, delay: 0.042, attack: 0.002, reverb: 0.6 });
}

export function playDagger() {
  const j = jitter(0.07);
  // AAA Supersonic Shadow Kunai: whip-crack air cut + metallic blade ZING + snappy pop
  noiseFX({ dur: 0.058, gain: 0.28, f0: 7600 * j, f1: 1150, filterType: 'bandpass', Q: 2.2, reverb: 0.18 });
  fmVoice({ carrierF0: 1950 * j, carrierF1: 820 * j, modFreq: 2890 * j, modDepth: 640, dur: 0.095, gain: 0.15, attack: 0.001, reverb: 0.24 });
  synthVoice({ type: 'triangle', f0: 320 * j, f1: 95, dur: 0.062, gain: 0.18, attack: 0.002, reverb: 0.12 });
}

export function playHit(hitKind = 'hit') {
  const kind = hitKind === true ? 'ice' : (hitKind || 'hit');
  const j = jitter(0.06);
  // Heavy core impact body
  synthVoice({ type: 'sine', f0: 160 * j, f1: 42, dur: 0.115, gain: 0.30, attack: 0.002, reverb: 0.16 });

  if (kind === 'ice') {
    // Crystalline glass-shatter crackle + 3 staggered ice shard pings
    noiseFX({ dur: 0.13, gain: 0.18, f0: 5400 * j, f1: 1800, filterType: 'highpass', reverb: 0.42 });
    fmVoice({ carrierF0: 2950 * j, carrierF1: 2100 * j, modFreq: 4410 * j, modDepth: 950, dur: 0.11, gain: 0.11, reverb: 0.5 });
    synthVoice({ type: 'sine', f0: 3650 * j, f1: 2900, dur: 0.09, gain: 0.065, delay: 0.02, attack: 0.002, reverb: 0.52 });
    synthVoice({ type: 'sine', f0: 4420 * j, f1: 3600, dur: 0.08, gain: 0.05, delay: 0.042, attack: 0.002, reverb: 0.55 });
  } else if (kind === 'arcane') {
    // Resonant plasma detonation boom + electric crack
    synthVoice({ type: 'sawtooth', f0: 460 * j, f1: 95, dur: 0.15, gain: 0.16, attack: 0.002, filterFreq: 3200, filterEndFreq: 280, filterQ: 3.8, drive: true, reverb: 0.35 });
    noiseFX({ dur: 0.09, gain: 0.2, f0: 3600 * j, f1: 720, filterType: 'bandpass', Q: 1.4, reverb: 0.28 });
    fmVoice({ carrierF0: 980 * j, carrierF1: 420, modFreq: 1640, modDepth: 480, dur: 0.11, gain: 0.08, reverb: 0.36 });
  } else {
    // Crisp metallic armor impact crunch (dagger / sword / stomp / push)
    noiseFX({ dur: 0.085, gain: 0.22, f0: 2600 * j, f1: 580, filterType: 'bandpass', Q: 1.4, reverb: 0.18 });
    fmVoice({ carrierF0: 1580 * j, carrierF1: 680, modFreq: 2370 * j, modDepth: 520, dur: 0.08, gain: 0.1, attack: 0.002, reverb: 0.26 });
    synthVoice({ type: 'square', f0: 420 * j, f1: 160, dur: 0.065, gain: 0.08, attack: 0.002, filterFreq: 1800, filterEndFreq: 520, drive: true });
  }
}

export function playBlock() {
  // Resonant hexagonal arcane shield clang
  synthVoice({ type: 'triangle', f0: 660, f1: 520, dur: 0.18, gain: 0.14, reverb: 0.45 });
  synthVoice({ type: 'sine', f0: 1320, f1: 990, dur: 0.22, gain: 0.09, delay: 0.01, reverb: 0.5 });
}

export function playDefendPush() {
  // Expanding arcane shockwave burst
  synthVoice({ type: 'sine', f0: 120, f1: 36, dur: 0.34, gain: 0.28, reverb: 0.25 });
  synthVoice({ type: 'sawtooth', f0: 180, f1: 560, dur: 0.24, gain: 0.14, filterFreq: 1900, reverb: 0.45 });
  noiseFX({ dur: 0.26, gain: 0.18, f0: 600, f1: 2600, filterType: 'bandpass', reverb: 0.38 });
}

export function playCoin() {
  const now = performance.now();
  if (now - lastCoinTime < 1400) {
    coinStreak = Math.min(6, coinStreak + 1);
  } else {
    coinStreak = 0;
  }
  lastCoinTime = now;
  const mult = Math.pow(1.06, coinStreak);
  synthVoice({ type: 'sine', f0: 987.77 * mult, f1: 987.77 * mult, dur: 0.09, gain: 0.11, reverb: 0.35 });
  synthVoice({ type: 'sine', f0: 1318.5 * mult, f1: 1318.5 * mult, dur: 0.18, gain: 0.11, delay: 0.055, reverb: 0.45 });
}

export function playPotion() {
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  notes.forEach((f, i) => {
    synthVoice({ type: 'sine', f0: f, f1: f * 1.01, dur: 0.24, gain: 0.1, delay: i * 0.055, reverb: 0.55 });
  });
}

export function playHurt() {
  synthVoice({ type: 'sawtooth', f0: 195, f1: 68, dur: 0.22, gain: 0.2, filterFreq: 900, reverb: 0.2 });
  noiseFX({ dur: 0.14, gain: 0.15, f0: 750, f1: 280, filterType: 'lowpass', reverb: 0.15 });
}

export function playEnemyDie() {
  synthVoice({ type: 'sine', f0: 150, f1: 42, dur: 0.28, gain: 0.22, reverb: 0.28 });
  synthVoice({ type: 'sawtooth', f0: 260, f1: 75, dur: 0.26, gain: 0.1, filterFreq: 1100, reverb: 0.35 });
  noiseFX({ dur: 0.22, gain: 0.14, f0: 1400, f1: 320, filterType: 'bandpass', reverb: 0.3 });
}

export function playBossDefeat() {
  // Seismic explosion + dark-fantasy victory chord
  synthVoice({ type: 'sine', f0: 110, f1: 28, dur: 0.65, gain: 0.32, reverb: 0.35 });
  noiseFX({ dur: 0.48, gain: 0.22, f0: 900, f1: 180, filterType: 'lowpass', reverb: 0.45 });
  const chord = [293.66, 440.0, 587.33, 739.99, 880.0];
  chord.forEach((f, i) => {
    synthVoice({ type: 'triangle', f0: f, f1: f, dur: 0.55, gain: 0.11, delay: 0.12 + i * 0.07, filterFreq: 2400, reverb: 0.6 });
  });
}

export function playLevelClear() {
  const notes = [440.0, 554.37, 659.25, 880.0, 1108.73];
  notes.forEach((f, i) => {
    synthVoice({ type: 'triangle', f0: f, f1: f * 1.01, dur: 0.32, gain: 0.12, delay: i * 0.085, reverb: 0.55 });
  });
}

export function playLocked() {
  synthVoice({ type: 'triangle', f0: 140, f1: 75, dur: 0.16, gain: 0.16, reverb: 0.22 });
  synthVoice({ type: 'sine', f0: 520, f1: 390, dur: 0.11, gain: 0.08, delay: 0.02, reverb: 0.3 });
}

export function playPortalUnlock() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    synthVoice({ type: 'sine', f0: f, f1: f * 1.015, dur: 0.28, gain: 0.11, delay: i * 0.065, reverb: 0.55 });
    synthVoice({ type: 'triangle', f0: f * 2, f1: f * 2, dur: 0.18, gain: 0.05, delay: i * 0.065 + 0.02, reverb: 0.65 });
  });
}
