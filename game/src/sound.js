// Sound, synthesised with WebAudio: short oscillator blips for swings, hits,
// blocks and the round bell. No audio files, no network. The context is
// created on the first user gesture, so a silent page never errors.
let audio = null;

function context() {
  if (audio) return audio;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio = new Ctor();
  } catch {
    return null;
  }
  return audio;
}

function blip(freq, dur, type, gain, slideTo) {
  const ctx = context();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Sound is garnish: a failed blip never breaks the game.
  }
}

/** Unlock the context from a gesture, so the first real sound plays. */
export function unlockSound() {
  context();
}

export const sound = {
  swing(weight) {
    blip(weight === 'heavy' ? 140 : 220, 0.09, 'sine', 0.12, 70);
  },
  hit(weight) {
    blip(weight === 'heavy' ? 90 : 160, 0.12, 'square', 0.16, 50);
    blip(1200, 0.05, 'triangle', 0.08, 600);
  },
  block() {
    blip(900, 0.06, 'square', 0.1, 700);
  },
  ko() {
    blip(520, 0.5, 'sawtooth', 0.14, 90);
  },
  fight() {
    blip(660, 0.12, 'square', 0.12);
    setTimeout(() => blip(880, 0.2, 'square', 0.12), 130);
  },
  draw() {
    blip(440, 0.3, 'sine', 0.1, 440);
  },
};
