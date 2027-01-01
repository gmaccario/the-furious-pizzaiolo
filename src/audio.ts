/**
 * All sound is synthesised with the Web Audio API: no files, no licences.
 * Effects are small jsfxr-style recipes; music is an original chiptune
 * tarantella played by a tiny step sequencer.
 *
 * Browsers only allow audio after a user gesture, so nothing plays until the
 * first click / key press (handled by unlock()).
 */

const MUTE_KEY = 'muted';

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxBus: GainNode;
let musicBus: GainNode;
let noiseBuf: AudioBuffer;
let muted = localStorage.getItem(MUTE_KEY) === '1';

const MUSIC_VOL = 0.55;
const SFX_VOL = 0.9;

function init(): void {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = SFX_VOL;
  sfxBus.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = MUSIC_VOL;
  musicBus.connect(master);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/** iPhones: sound plays even with the ring/silent switch on silent, like a game should (Safari 17+). */
function playThroughSilentSwitch(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
}

/**
 * Call once at startup: audio starts on the first tap, click or key press.
 *
 * iPhones are strict: a pointerdown or touchstart doesn't count as a gesture (only the touchend
 * or click that follows does), and the sound stops when the page is hidden or a call comes in
 * ("interrupted"). So every gesture tries again until the sound runs, and again after any stop.
 */
export function setupAudioUnlock(): void {
  playThroughSilentSwitch();
  const unlock = () => {
    init();
    if (ctx!.state !== 'running') {
      void ctx!.resume();
      // Old iPhones also want a sound started inside the gesture: one silent sample
      const blip = ctx!.createBufferSource();
      blip.buffer = ctx!.createBuffer(1, 1, ctx!.sampleRate);
      blip.connect(ctx!.destination);
      blip.start();
    }
    if (wantedTrack) music.play(wantedTrack);
  };
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, unlock, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume();
  });
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
  return muted;
}

/** Lower the music (pause menu). */
export function duckMusic(on: boolean): void {
  if (ctx) musicBus.gain.setTargetAtTime(on ? MUSIC_VOL * 0.25 : MUSIC_VOL, ctx.currentTime, 0.05);
}

// ---------------- Building blocks ----------------

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  to?: number; // slide to this frequency
  dur: number;
  vol?: number;
  attack?: number;
  at?: number; // start delay (s)
  vibrato?: { rate: number; depth: number };
  bus?: GainNode;
  filter?: number; // low-pass cutoff
}

function tone(o: ToneOpts): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + (o.at ?? 0);
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'square';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.dur);

  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    depth.gain.value = o.vibrato.depth;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + o.dur);
  }

  const g = envelope(t0, o.attack ?? 0.005, o.dur, o.vol ?? 0.2);
  let node: AudioNode = osc;
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.filter;
    node = node.connect(f);
  }
  node.connect(g).connect(o.bus ?? sfxBus);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.02);
}

interface NoiseOpts {
  dur: number;
  vol?: number;
  type?: BiquadFilterType;
  freq?: number;
  to?: number; // filter sweep
  q?: number;
  at?: number;
  bus?: GainNode;
}

function noise(o: NoiseOpts): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + (o.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.frequency.setValueAtTime(o.freq ?? 2000, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  f.Q.value = o.q ?? 1;
  const g = envelope(t0, 0.003, o.dur, o.vol ?? 0.2);
  src.connect(f).connect(g).connect(o.bus ?? sfxBus);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + o.dur + 0.02);
}

function envelope(t0: number, attack: number, dur: number, vol: number): GainNode {
  const g = ctx!.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  return g;
}

/** Quick arpeggio of MIDI notes. */
function arp(notes: number[], step: number, type: OscillatorType = 'square', vol = 0.15, len = 0.12): void {
  notes.forEach((n, i) => tone({ type, freq: midi(n), dur: len, vol, at: i * step }));
}

// ---------------- Sound effects ----------------

export const sfx = {
  /** Pizza whooshes out of Luigi's hand. */
  throw(): void {
    noise({ dur: 0.12, vol: 0.12, type: 'bandpass', freq: 1800, to: 500, q: 2 });
    tone({ type: 'square', freq: 520, to: 780, dur: 0.05, vol: 0.05 });
  },
  /** Pizza lands on someone who survives. */
  hit(): void {
    noise({ dur: 0.09, vol: 0.25, freq: 900 });
    tone({ type: 'sine', freq: 180, to: 70, dur: 0.12, vol: 0.35 });
  },
  /** Tomato splat + poof + pigeon flutter. */
  defeat(): void {
    noise({ dur: 0.1, vol: 0.28, freq: 1200, to: 300 });
    tone({ type: 'square', freq: 500, to: 950, dur: 0.09, vol: 0.08, at: 0.03 });
    for (let i = 0; i < 4; i++) noise({ dur: 0.04, vol: 0.08, type: 'bandpass', freq: 2500, q: 3, at: 0.1 + i * 0.05 });
  },
  /** Paper tearing: a crackle of tiny high bursts. */
  posterRip(): void {
    for (let i = 0; i < 7; i++) {
      noise({ dur: 0.03, vol: 0.14, type: 'highpass', freq: 2500 + Math.random() * 2500, at: i * 0.022 });
    }
  },
  /** Pizza bounces off the boss's armour. */
  tink(): void {
    tone({ type: 'triangle', freq: 1800, to: 1500, dur: 0.07, vol: 0.12 });
  },
  /** Luigi loses a heart. */
  hurt(): void {
    tone({ type: 'square', freq: 330, to: 110, dur: 0.28, vol: 0.18 });
    noise({ dur: 0.15, vol: 0.18, freq: 700 });
  },
  /** Microphone feedback: a rising, wobbling squeal. */
  micSqueal(): void {
    tone({ type: 'sine', freq: 2200, to: 3400, dur: 0.85, vol: 0.06, vibrato: { rate: 14, depth: 80 } });
    tone({ type: 'square', freq: 1100, to: 1700, dur: 0.85, vol: 0.025, filter: 3000 });
  },
  /** One sound wave out of the speakers: a low thump with a buzz. */
  micWave(): void {
    tone({ type: 'sawtooth', freq: 180, to: 70, dur: 0.18, vol: 0.12, filter: 900 });
    noise({ dur: 0.12, vol: 0.06, type: 'bandpass', freq: 900, q: 2 });
  },
  /** The boss head screams (volleys, entrance, re-arming). */
  scream(long = false): void {
    const dur = long ? 1.0 : 0.45;
    tone({ type: 'sawtooth', freq: 260, to: 140, dur, vol: 0.12, filter: 1400, vibrato: { rate: 18, depth: 25 } });
    tone({ type: 'square', freq: 390, to: 200, dur, vol: 0.05, filter: 1200, vibrato: { rate: 21, depth: 30 } });
    noise({ dur: dur * 0.9, vol: 0.06, type: 'bandpass', freq: 1200, q: 1.5 });
  },
  /** Cop winds up: rising police-whistle chirp. */
  chargeWarn(): void {
    tone({ type: 'square', freq: 900, to: 1800, dur: 0.18, vol: 0.07 });
    tone({ type: 'square', freq: 900, to: 1800, dur: 0.18, vol: 0.07, at: 0.22 });
  },
  /** Pepper spray: a short shake-rattle, then a long hiss. */
  sprayShake(): void {
    for (let i = 0; i < 3; i++) noise({ dur: 0.04, vol: 0.08, type: 'bandpass', freq: 3000, q: 4, at: i * 0.07 });
  },
  spray(): void {
    noise({ dur: 0.6, vol: 0.12, type: 'highpass', freq: 2500, to: 4000 });
  },
  /** Cop charges: a heavy stomp-whoosh. */
  charge(): void {
    noise({ dur: 0.25, vol: 0.16, type: 'bandpass', freq: 600, to: 1500, q: 1.5 });
  },
  /** Hoodie shouts: gibberish "blah-blah" blips. */
  shout(): void {
    for (let i = 0; i < 3; i++) {
      const f = 180 + Math.random() * 120;
      tone({ type: 'sawtooth', freq: f, to: f * 0.8, dur: 0.07, vol: 0.06, filter: 1600, at: i * 0.08, vibrato: { rate: 30, depth: 20 } });
    }
  },
  /** Combo multiplier went up: a rising blip, higher for bigger combos. */
  comboUp(mult: number): void {
    const base = 440 * 2 ** ((mult - 2) * 4 / 12);
    tone({ type: 'square', freq: base, dur: 0.07, vol: 0.06, filter: 3000 });
    tone({ type: 'square', freq: base * 1.5, dur: 0.12, vol: 0.06, at: 0.07, filter: 3000 });
  },
  /** Nonna meter is full. */
  nonnaReady(): void {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.08, vol: 0.06, at: i * 0.06 }));
  },
  /** Nonna's call as she charges in: a shrill rising "eeeh!" and a whoosh. */
  nonnaCall(): void {
    tone({ type: 'sawtooth', freq: 500, to: 1100, dur: 0.35, vol: 0.06, filter: 2500, vibrato: { rate: 18, depth: 30 } });
    tone({ type: 'sawtooth', freq: 1100, to: 800, dur: 0.25, vol: 0.05, at: 0.35, filter: 2500, vibrato: { rate: 18, depth: 30 } });
    noise({ dur: 0.5, vol: 0.08, type: 'bandpass', freq: 800, to: 2500, q: 1 });
  },
  /** Rush hour is coming: two quick bike bells. */
  bikeBell(): void {
    for (const at of [0, 0.16, 0.6, 0.76]) {
      tone({ type: 'sine', freq: 2350, dur: 0.12, vol: 0.06, at });
      tone({ type: 'sine', freq: 3120, dur: 0.1, vol: 0.03, at });
    }
  },
  /** A pack of cyclists whooshing past, a last bell. */
  bikesBy(): void {
    noise({ dur: 1.1, vol: 0.08, type: 'bandpass', freq: 600, to: 1800, q: 0.8 });
    tone({ type: 'sine', freq: 2350, dur: 0.1, vol: 0.04, at: 0.5 });
  },
  /** A rocket goes up: rising whistle. */
  rocket(): void {
    tone({ type: 'sine', freq: 900, to: 2600, dur: 0.7, vol: 0.04 });
    noise({ dur: 0.7, vol: 0.04, type: 'highpass', freq: 3000 });
  },
  /** A banger's fuse fizzing. */
  fuse(): void {
    noise({ dur: 1, vol: 0.05, type: 'highpass', freq: 5000 });
  },
  /** Firework bang. */
  boom(): void {
    noise({ dur: 0.5, vol: 0.3, type: 'lowpass', freq: 1800, to: 120 });
    tone({ type: 'sine', freq: 110, to: 40, dur: 0.3, vol: 0.2 });
    noise({ dur: 0.4, vol: 0.05, type: 'highpass', freq: 5000, at: 0.08 }); // crackle
  },
  /** A fatbike thug crashes off his bike. */
  bikeCrash(): void {
    noise({ dur: 0.25, vol: 0.2, type: 'bandpass', freq: 1200, q: 1 });
    tone({ type: 'square', freq: 160, to: 60, dur: 0.18, vol: 0.06, filter: 900 });
  },
  /** A gust of wind: a long airy whoosh. */
  gust(): void {
    noise({ dur: 1.6, vol: 0.09, type: 'bandpass', freq: 400, to: 1200, q: 0.7 });
  },
  /** The Polder Devil roars. */
  devilRoar(): void {
    tone({ type: 'sawtooth', freq: 120, to: 70, dur: 0.6, vol: 0.09, filter: 700, vibrato: { rate: 9, depth: 12 } });
    noise({ dur: 0.6, vol: 0.06, type: 'lowpass', freq: 900 });
  },
  /** Fire bursting out of the ground (the fire line). */
  fireWhoosh(): void {
    noise({ dur: 0.7, vol: 0.16, type: 'lowpass', freq: 600, to: 2400 });
  },
  /** A stone wing piece cracks off. */
  stoneCrack(): void {
    tone({ type: 'square', freq: 110, to: 45, dur: 0.12, vol: 0.12 });
    noise({ dur: 0.3, vol: 0.18, type: 'lowpass', freq: 1800, to: 300 });
  },
  /** Mister Rancid's smug laugh, like at a press conference: "ho-ho-ho". */
  rancidLaugh(): void {
    for (let i = 0; i < 3; i++) tone({ type: 'sawtooth', freq: 190 - i * 14, to: 150 - i * 14, dur: 0.14, vol: 0.08, filter: 1100, at: i * 0.16, vibrato: { rate: 14, depth: 6 } });
  },
  /** A press microphone knocked off his lectern: a thunk and a squeal of feedback. */
  micKnock(): void {
    tone({ type: 'square', freq: 220, to: 110, dur: 0.07, vol: 0.09 });
    tone({ type: 'sine', freq: 2600, to: 3400, dur: 0.35, vol: 0.05, at: 0.05, vibrato: { rate: 9, depth: 40 } });
  },
  /** A radioactive cloud: a Geiger counter crackling. */
  geiger(): void {
    for (let i = 0; i < 14; i++) noise({ dur: 0.012, vol: 0.14, type: 'highpass', freq: 3000, at: Math.random() * 0.7 });
  },
  /** A giant gold coin rolling across the cobbles: rumble plus a metallic ring. */
  coinRoll(): void {
    noise({ dur: 1.1, vol: 0.1, type: 'lowpass', freq: 300, to: 600 });
    for (const [f, at] of [[1568, 0], [2093, 0.05]] as const) tone({ type: 'triangle', freq: f, dur: 0.9, vol: 0.05, at });
  },
  /** Rain starts: a soft rising hiss. */
  rain(): void {
    noise({ dur: 2.5, vol: 0.07, type: 'highpass', freq: 1800, to: 3200, q: 0.5 });
  },
  /** Berlin's techno: a punchy kick (plus an off-beat hat on the drop). */
  technoKick(drop: boolean): void {
    tone({ type: 'sine', freq: 150, to: 42, dur: 0.18, vol: drop ? 0.42 : 0.34 });
    noise({ dur: 0.02, vol: 0.12, type: 'highpass', freq: 3000 });
    if (drop) noise({ dur: 0.05, vol: 0.07, type: 'highpass', freq: 7000, at: 0.215 });
  },
  /** The drop: a deep sawtooth bass sweeping open. */
  bassDrop(): void {
    tone({ type: 'sawtooth', freq: 55, dur: 1.2, vol: 0.14, filter: 500, vibrato: { rate: 7, depth: 3 } });
    noise({ dur: 0.9, vol: 0.07, type: 'bandpass', freq: 300, to: 3000, q: 1.5 });
  },
  /** The ground cracks before a wall comes up. */
  wallRumble(): void {
    noise({ dur: 1, vol: 0.12, type: 'lowpass', freq: 180, to: 420 });
    for (let i = 0; i < 4; i++) noise({ dur: 0.05, vol: 0.08, type: 'bandpass', freq: 900, q: 3, at: 0.2 + i * 0.2 });
  },
  /** Concrete slabs shoving up out of the ground. */
  wallRise(): void {
    tone({ type: 'square', freq: 70, to: 40, dur: 0.3, vol: 0.12, filter: 400 });
    noise({ dur: 0.45, vol: 0.2, type: 'lowpass', freq: 1400, to: 200 });
  },
  /** ...and grinding back down. */
  wallSink(): void {
    noise({ dur: 0.6, vol: 0.12, type: 'lowpass', freq: 500, to: 120 });
  },
  /** Der Maler squeals orders: a furious pig. */
  malerSqueal(loud = false): void {
    tone({ type: 'sawtooth', freq: loud ? 620 : 520, to: loud ? 1100 : 880, dur: loud ? 0.5 : 0.28, vol: 0.07, filter: 2600, vibrato: { rate: 22, depth: 40 } });
    tone({ type: 'square', freq: 160, to: 110, dur: 0.16, vol: 0.06, at: loud ? 0.45 : 0.24, filter: 900 }); // a grunt
  },
  /** The tank's cannon fires a brush: a dull boom and a whoosh. */
  brushShot(): void {
    tone({ type: 'sine', freq: 110, to: 40, dur: 0.22, vol: 0.3 });
    noise({ dur: 0.25, vol: 0.14, type: 'bandpass', freq: 1200, to: 400, q: 1.2 });
  },
  /** Grey paint: a wet slap. */
  paintSplash(): void {
    noise({ dur: 0.22, vol: 0.18, type: 'lowpass', freq: 1600, to: 250 });
    tone({ type: 'sine', freq: 240, to: 90, dur: 0.12, vol: 0.12 });
  },
  /** Grey paint pouring in from the edges. */
  paintPour(): void {
    noise({ dur: 1.4, vol: 0.09, type: 'lowpass', freq: 400, to: 900, q: 0.8 });
  },
  /** Luigi slips on the wet cobbles / a puddle splash. */
  puddle(): void {
    noise({ dur: 0.14, vol: 0.06, type: 'bandpass', freq: 1500, to: 700, q: 2 });
  },
  /** A fireball goes out. */
  fizzle(): void {
    noise({ dur: 0.2, vol: 0.1, type: 'highpass', freq: 2500 });
  },
  /** Someone falls into the canal: a plop and a burst of water. */
  splash(): void {
    tone({ type: 'sine', freq: 600, to: 140, dur: 0.12, vol: 0.14 });
    noise({ dur: 0.45, vol: 0.14, type: 'lowpass', freq: 2500, to: 400, at: 0.05 });
  },
  /** Luigi slips into the urinal: a zip and a clank of the iron screen. */
  hideIn(): void {
    noise({ dur: 0.18, vol: 0.12, type: 'bandpass', freq: 900, to: 3500, q: 3 });
    tone({ type: 'square', freq: 330, to: 260, dur: 0.06, vol: 0.06, at: 0.16, filter: 1200 });
  },
  /** Inside, Luigi whistles a little tune, innocent. */
  whistle(): void {
    [79, 83, 86, 83, 79, 76].forEach((n, i) =>
      tone({ type: 'sine', freq: midi(n), to: midi(n) * 1.02, dur: 0.16, vol: 0.07, at: 0.35 + i * 0.2 }),
    );
  },
  /** Out he comes: the flush. */
  hideOut(): void {
    noise({ dur: 0.7, vol: 0.13, type: 'lowpass', freq: 3000, to: 300 });
    tone({ type: 'sine', freq: 500, to: 180, dur: 0.25, vol: 0.06, at: 0.3 });
  },
  /** Pizza on a boat: a wooden thunk. */
  boatHit(): void {
    tone({ type: 'triangle', freq: 180, to: 110, dur: 0.1, vol: 0.14 });
    noise({ dur: 0.08, vol: 0.08, type: 'lowpass', freq: 900 });
  },
  /** A boat goes down: glug, glug, glug. */
  sink(): void {
    for (let i = 0; i < 4; i++) tone({ type: 'sine', freq: 320 - i * 40, to: 120 - i * 15, dur: 0.12, vol: 0.12, at: 0.15 + i * 0.2 });
    noise({ dur: 0.9, vol: 0.1, type: 'lowpass', freq: 1800, to: 250 });
  },
  /** Slipper slap. */
  slap(): void {
    noise({ dur: 0.06, vol: 0.25, type: 'highpass', freq: 1500 });
    tone({ type: 'sine', freq: 220, to: 90, dur: 0.08, vol: 0.12 });
  },
  /** Power-up taken. */
  powerUp(): void {
    [392, 523, 659, 784].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.07, vol: 0.06, at: i * 0.045, filter: 3000 }));
    noise({ dur: 0.2, vol: 0.05, type: 'highpass', freq: 4000, at: 0.1 }); // sizzle
  },
  /** Moka about to blow: bubbling, rising hiss. */
  mokaHiss(): void {
    noise({ dur: 0.7, vol: 0.1, type: 'bandpass', freq: 1500, to: 5000, q: 1 });
    for (let i = 0; i < 5; i++) tone({ type: 'sine', freq: 300 + Math.random() * 300, to: 700, dur: 0.05, vol: 0.05, at: i * 0.12 });
  },
  /** Moka blast: deep boom with a splash. */
  mokaBoom(): void {
    noise({ dur: 0.6, vol: 0.3, type: 'lowpass', freq: 1800, to: 120 });
    tone({ type: 'sine', freq: 120, to: 35, dur: 0.5, vol: 0.25 });
    noise({ dur: 0.35, vol: 0.08, type: 'highpass', freq: 3000, at: 0.08 }); // splash
  },
  /** A heart appears in the square: soft sparkle. */
  heartAppear(): void {
    tone({ type: 'triangle', freq: 1320, dur: 0.12, vol: 0.06 });
    tone({ type: 'triangle', freq: 1760, dur: 0.16, vol: 0.05, at: 0.09 });
  },
  /** Heart taken: happy rising arpeggio. */
  heartPickup(): void {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.1, vol: 0.06, at: i * 0.07, filter: 3000 }));
  },
  /** Scooter horn: "beep-beep". */
  horn(): void {
    for (const at of [0, 0.16]) {
      tone({ type: 'square', freq: 520, dur: 0.11, vol: 0.08, at, filter: 2200 });
      tone({ type: 'square', freq: 655, dur: 0.11, vol: 0.06, at, filter: 2200 });
    }
  },
  /** Auto blu horn: a deeper, longer "honk-honk". */
  carHorn(): void {
    for (const at of [0, 0.22]) {
      tone({ type: 'sawtooth', freq: 330, dur: 0.17, vol: 0.07, at, filter: 1400 });
      tone({ type: 'sawtooth', freq: 415, dur: 0.17, vol: 0.05, at, filter: 1400 });
    }
  },
  /** The story begins: a little mandolin tremolo phrase (A minor). */
  storyJingle(): void {
    const phrase: [number, number, number][] = [[69, 0, 0.3], [72, 0.3, 0.3], [76, 0.6, 0.3], [74, 0.9, 0.3], [72, 1.2, 0.6]];
    for (const [n, at, dur] of phrase) {
      const freq = 440 * 2 ** ((n - 69) / 12);
      for (let k = 0; k < dur / 0.06; k++) tone({ type: 'triangle', freq, dur: 0.05, vol: 0.06, at: at + k * 0.06 }); // tremolo
    }
  },
  /** A photo is dealt onto the table. */
  cardDeal(): void {
    noise({ dur: 0.16, vol: 0.09, type: 'bandpass', freq: 2600, to: 800, q: 1.5 });
  },
  /** Rome's motorcade is coming: a two-tone siren. */
  siren(): void {
    for (let i = 0; i < 4; i++) {
      tone({ type: 'square', freq: i % 2 ? 740 : 990, dur: 0.24, vol: 0.05, at: i * 0.26, filter: 1800 });
    }
  },
  /** Milan's tram is coming: "ding ding". */
  tramBell(): void {
    for (const at of [0, 0.32]) {
      tone({ type: 'triangle', freq: 1320, dur: 0.5, vol: 0.12, at });
      tone({ type: 'sine', freq: 1980, dur: 0.3, vol: 0.05, at });
    }
  },
  /** The métro's warning: the door buzzer, then a falling two-note chime. */
  metroChime(): void {
    tone({ type: 'square', freq: 220, dur: 0.45, vol: 0.06 });
    tone({ type: 'sine', freq: 988, dur: 0.35, vol: 0.12, at: 0.6 });
    tone({ type: 'sine', freq: 784, dur: 0.5, vol: 0.12, at: 0.95 });
  },
  /** The U-Bahn's doors closing: a quick run of high beeps, then the hiss of the doors. */
  ubahnDoors(): void {
    for (let i = 0; i < 4; i++) tone({ type: 'square', freq: 1320, dur: 0.07, vol: 0.05, at: i * 0.14 });
    noise({ dur: 0.35, vol: 0.06, type: 'highpass', freq: 2500, at: 0.65 });
  },
  /** A métro train clattering past: rumble plus the rhythm of the wheels on the rail joints. */
  metroBy(): void {
    noise({ dur: 1.4, vol: 0.12, type: 'lowpass', freq: 500, to: 160 });
    for (let i = 0; i < 6; i++) noise({ dur: 0.05, vol: 0.08, type: 'bandpass', freq: 900, at: 0.1 + i * 0.2 });
  },
  /** Something big rolling past. */
  rumbleBy(): void {
    noise({ dur: 1.2, vol: 0.12, type: 'lowpass', freq: 400, to: 150 });
  },
  /** Scooter breaks under Luigi. */
  crash(): void {
    noise({ dur: 0.35, vol: 0.22, type: 'lowpass', freq: 2500, to: 300 });
    tone({ type: 'square', freq: 300, to: 60, dur: 0.3, vol: 0.08 });
    tone({ type: 'triangle', freq: 1800, to: 1200, dur: 0.12, vol: 0.05, at: 0.05 }); // tinkle
  },
  /** Speech bubble popped by a pizza. */
  pop(): void {
    tone({ type: 'sine', freq: 700, to: 1400, dur: 0.06, vol: 0.12 });
  },
  /** Tentacle rising: a tense whine before the slam. */
  slamWarn(): void {
    tone({ type: 'triangle', freq: 140, to: 420, dur: 0.85, vol: 0.08 });
  },
  /** Tentacle hits the ground. */
  slam(): void {
    tone({ type: 'sine', freq: 90, to: 35, dur: 0.4, vol: 0.5 });
    noise({ dur: 0.35, vol: 0.3, freq: 500, to: 120 });
  },
  /** Weak spot hit: crunchy and big. */
  bigHit(): void {
    tone({ type: 'square', freq: 880, to: 110, dur: 0.35, vol: 0.18 });
    tone({ type: 'sine', freq: 120, to: 40, dur: 0.45, vol: 0.45 });
    noise({ dur: 0.3, vol: 0.3, freq: 2500, to: 200 });
  },
  /** Boss explodes. */
  bossDeath(): void {
    for (let i = 0; i < 5; i++) {
      noise({ dur: 0.4, vol: 0.25, freq: 900, to: 100, at: i * 0.12 });
      tone({ type: 'sine', freq: 100 - i * 10, to: 30, dur: 0.4, vol: 0.3, at: i * 0.12 });
    }
  },
  /** Rumble before the boss appears. */
  rumble(): void {
    noise({ dur: 1.8, vol: 0.2, freq: 160, q: 0.7 });
    tone({ type: 'sine', freq: 50, to: 40, dur: 1.8, vol: 0.25 });
  },
  // ---------- The datacenter ----------
  /** The Algorithm speaks: a quick run of digital chirps. */
  algoVoice(loud = false): void {
    for (let i = 0; i < (loud ? 8 : 4); i++)
      tone({ type: 'square', freq: 400 + Math.random() * 900, dur: 0.04, vol: loud ? 0.1 : 0.07, at: i * 0.045, filter: 3000 });
  },
  /** A hologram flickers up: a buzz of static and a wobbling tone. */
  glitch(): void {
    noise({ dur: 0.25, vol: 0.14, type: 'bandpass', freq: 2400, q: 4 });
    tone({ type: 'sawtooth', freq: 220, to: 330, dur: 0.25, vol: 0.06, vibrato: { rate: 30, depth: 40 } });
  },
  /** The lights go out: everything winds down. */
  powerDown(): void {
    tone({ type: 'sawtooth', freq: 440, to: 40, dur: 0.9, vol: 0.12, filter: 1200 });
    noise({ dur: 0.3, vol: 0.12, freq: 600, at: 0.1 });
  },
  /** The lights come back: a rising hum and a click. */
  powerOn(): void {
    tone({ type: 'sawtooth', freq: 60, to: 240, dur: 0.6, vol: 0.08, filter: 900 });
    tone({ type: 'square', freq: 1200, dur: 0.03, vol: 0.08, at: 0.6 });
  },
  /** Cold vapour hissing out of a floor vent. */
  hiss(): void {
    noise({ dur: 0.9, vol: 0.14, type: 'highpass', freq: 3000, to: 5000 });
  },
  /** An overheating server's warning beep. */
  beep(): void {
    tone({ type: 'square', freq: 1760, dur: 0.07, vol: 0.08 });
  },
  /** A rack creaking as it starts to tip. */
  creak(): void {
    tone({ type: 'sawtooth', freq: 90, to: 140, dur: 0.5, vol: 0.08, vibrato: { rate: 12, depth: 10 }, filter: 700 });
  },
  /** A pizza cools an overheating server: a sizzle and a happy chirp. */
  cooled(): void {
    noise({ dur: 0.3, vol: 0.14, type: 'highpass', freq: 2500 });
    arp([84, 88], 0.06, 'square', 0.08, 0.08);
  },
  /** A server bursts: a crackling bang. */
  burst(): void {
    noise({ dur: 0.5, vol: 0.32, freq: 1800, to: 120 });
    tone({ type: 'sine', freq: 140, to: 40, dur: 0.4, vol: 0.3 });
    for (let i = 0; i < 5; i++) noise({ dur: 0.04, vol: 0.1, type: 'bandpass', freq: 4000, q: 3, at: 0.08 + i * 0.06 });
  },
  waveStart(): void {
    arp([69, 72, 76], 0.08);
  },
  waveClear(): void {
    arp([72, 76, 79, 84], 0.07, 'square', 0.14, 0.16);
  },
  victory(): void {
    arp([69, 72, 76, 81, 76, 81, 84, 88], 0.11, 'square', 0.16, 0.2);
    arp([45, 52, 57], 0.3, 'triangle', 0.25, 0.4);
  },
  gameOver(): void {
    arp([76, 72, 69, 64, 57], 0.16, 'triangle', 0.2, 0.3);
  },
  /** UI: menu move / confirm. */
  select(): void {
    tone({ type: 'square', freq: 660, dur: 0.05, vol: 0.08 });
  },
  confirm(): void {
    arp([72, 79], 0.06, 'square', 0.1, 0.08);
  },
};

// ---------------- Music: an original 6/8 tarantella in A minor ----------------

type Track = 'level' | 'boss';

/** 8 bars x 6 eighth notes (MIDI, 0 = rest). */
const MELODY = [
  [69, 72, 76, 81, 76, 72],
  [71, 74, 76, 80, 76, 74],
  [69, 72, 76, 81, 83, 84],
  [83, 81, 80, 81, 0, 0],
  [74, 77, 81, 86, 81, 77],
  [72, 76, 81, 84, 81, 76],
  [71, 74, 77, 76, 74, 71],
  [69, 64, 69, 0, 0, 0],
];
/** Bass: two dotted quarters per bar (Am | E | Am | E | Dm | Am | E | Am). */
const BASS = [
  [45, 40], [40, 35], [45, 40], [40, 40],
  [38, 45], [45, 40], [40, 44], [45, 45],
];

const TRACKS: Record<Track, { bpm: number; transpose: number; lead: OscillatorType; drivingBass: boolean; leadVol: number }> = {
  level: { bpm: 150, transpose: 0, lead: 'square', drivingBass: false, leadVol: 0.05 },
  boss: { bpm: 178, transpose: -5, lead: 'sawtooth', drivingBass: true, leadVol: 0.045 },
};

let wantedTrack: Track | null = null;

class Sequencer {
  private track: Track | null = null;
  private step = 0;
  private nextTime = 0;
  private timer = 0;

  play(track: Track): void {
    wantedTrack = track;
    if (!ctx || this.track === track) return;
    this.stop();
    this.track = track;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop(): void {
    window.clearInterval(this.timer);
    this.track = null;
  }

  /** Look-ahead scheduling: queue notes ~120ms ahead so timing stays tight. */
  private schedule(): void {
    if (!ctx || !this.track) return;
    const cfg = TRACKS[this.track];
    const eighth = 60 / cfg.bpm / 2;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime - ctx.currentTime, eighth, cfg);
      this.nextTime += eighth;
      this.step = (this.step + 1) % (MELODY.length * 6);
    }
  }

  private playStep(step: number, at: number, eighth: number, cfg: (typeof TRACKS)[Track]): void {
    const bar = Math.floor(step / 6);
    const i = step % 6;
    const bus = musicBus;
    at = Math.max(0, at);

    // Lead: each eighth played as two quick plucks = mandolin tremolo
    const n = MELODY[bar][i];
    if (n) {
      const f = midi(n + cfg.transpose);
      tone({ type: cfg.lead, freq: f, dur: eighth * 0.48, vol: cfg.leadVol, at, bus, filter: 3000 });
      tone({ type: cfg.lead, freq: f, dur: eighth * 0.45, vol: cfg.leadVol * 0.8, at: at + eighth / 2, bus, filter: 3000 });
    }

    // Bass
    const root = BASS[bar][i < 3 ? 0 : 1] + cfg.transpose;
    if (cfg.drivingBass) {
      tone({ type: 'triangle', freq: midi(root + (i % 2 ? 12 : 0)), dur: eighth * 0.9, vol: 0.16, at, bus });
    } else if (i === 0 || i === 3) {
      tone({ type: 'triangle', freq: midi(root), dur: eighth * 2.7, vol: 0.18, at, bus });
    }

    // Drums: kick on the beats, tambourine-ish hats in between
    if (i === 0 || i === 3) {
      tone({ type: 'sine', freq: 130, to: 45, dur: 0.12, vol: 0.3, at, bus });
    } else {
      noise({ dur: 0.04, vol: i === 5 ? 0.06 : 0.035, type: 'highpass', freq: 6000, at, bus });
    }
  }
}

export const music = new Sequencer();
