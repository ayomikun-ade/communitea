/**
 * LetsRecap soundtrack: an original amapiano-style groove synthesised live with Web Audio
 * (no audio files, no licensing). 112 BPM, 16th-note grid, 4-bar loop:
 *   log drum (the bouncy pitch-bent bass), soft four-on-the-floor kick, backbeat claps,
 *   swung shakers, woodblock percs, jazzy Rhodes-style chord stabs, and a log-drum fill.
 *
 * Timing uses the standard look-ahead scheduler (events are placed on the audio clock a
 * little ahead of time), so it stays tight even when the page is busy.
 */

export const BPM = 112;
const STEP = 60 / BPM / 4; // one 16th note, in seconds
const STEPS_PER_BAR = 16;
const BARS = 4;
const LOOP_STEPS = STEPS_PER_BAR * BARS;
const SWING = 0.16; // fraction of a step that off-16ths are pushed late

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// Fm9 → Dbmaj9 → Bbm9 → Ebmaj9 (original progression)
const PROGRESSION: { root: number; chord: number[] }[] = [
  { root: 41, chord: [56, 60, 63, 67] }, // F  : Ab C Eb G
  { root: 37, chord: [53, 56, 60, 63] }, // Db : F Ab C Eb
  { root: 46, chord: [56, 60, 61, 65] }, // Bb : Ab C Db F
  { root: 39, chord: [55, 58, 62, 65] }, // Eb : G Bb D F
];

// Log drum: step in bar → semitones above the bar's root
const LOG_PATTERN: Record<number, number> = { 0: 0, 3: 0, 6: 7, 8: 0, 10: 10, 11: 12, 14: 7 };
const LOG_FILL: Record<number, number> = {
  0: 0,
  3: 0,
  6: 7,
  8: 0,
  10: 12,
  11: 10,
  12: 7,
  13: 5,
  14: 3,
  15: 0,
};
const SHAKER_ACCENT = [0.32, 0.12, 0.55, 0.16];
const PERC_STEPS = new Set([2, 7, 13]);
const STAB_STEPS: Record<number, number> = { 0: 1.6, 7: 0.35, 10: 0.45 }; // step → length (s)

interface Bus {
  ctx: BaseAudioContext;
  out: GainNode; // dry mix → compressor
  reverbSend: GainNode;
  noise: AudioBuffer;
}

function createBus(ctx: BaseAudioContext, destination: AudioNode): Bus {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 8;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  comp.connect(destination);

  const out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(comp);

  // Small room reverb from a generated impulse response.
  const seconds = 1.6;
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3.2);
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  const reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.32;
  reverbSend.connect(convolver);
  convolver.connect(comp);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  return { ctx, out, reverbSend, noise };
}

function saturationCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(amount * x) / Math.tanh(amount);
  }
  return curve;
}

let cachedCurve: Float32Array<ArrayBuffer> | null = null;

function kick(bus: Bus, t: number, level: number) {
  const { ctx } = bus;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  osc.connect(gain).connect(bus.out);
  osc.start(t);
  osc.stop(t + 0.4);
}

function logDrum(bus: Bus, t: number, note: number, level: number) {
  const { ctx } = bus;
  const f = midi(note);
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  // The signature "bwomp": starts sharp and bends down onto the note.
  osc.frequency.setValueAtTime(f * 1.9, t);
  osc.frequency.exponentialRampToValueAtTime(f, t + 0.045);

  const shaper = ctx.createWaveShaper();
  cachedCurve ??= saturationCurve(3.4);
  shaper.curve = cachedCurve;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2200, t);
  lp.frequency.exponentialRampToValueAtTime(650, t + 0.3);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);

  osc.connect(shaper).connect(lp).connect(gain).connect(bus.out);
  osc.start(t);
  osc.stop(t + 0.45);
}

function noiseHit(
  bus: Bus,
  t: number,
  opts: {
    type: BiquadFilterType;
    freq: number;
    q?: number;
    level: number;
    decay: number;
    reverb?: number;
  }
) {
  const { ctx } = bus;
  const src = ctx.createBufferSource();
  src.buffer = bus.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type;
  filter.frequency.value = opts.freq;
  if (opts.q) filter.Q.value = opts.q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(opts.level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + opts.decay);
  src.connect(filter).connect(gain).connect(bus.out);
  if (opts.reverb) {
    const send = ctx.createGain();
    send.gain.value = opts.reverb;
    gain.connect(send).connect(bus.reverbSend);
  }
  src.start(t, Math.random() * 0.5);
  src.stop(t + opts.decay + 0.02);
}

function clap(bus: Bus, t: number, level: number) {
  // Three quick bursts then a short tail: the classic hand-clap smear.
  [0, 0.011, 0.022].forEach((d) =>
    noiseHit(bus, t + d, { type: 'bandpass', freq: 1500, q: 1.1, level: level * 0.7, decay: 0.03 })
  );
  noiseHit(bus, t + 0.03, {
    type: 'bandpass',
    freq: 1300,
    q: 0.9,
    level,
    decay: 0.18,
    reverb: 0.6,
  });
}

function woodblock(bus: Bus, t: number, freq: number, level: number) {
  const { ctx } = bus;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  osc.connect(gain).connect(bus.out);
  const send = ctx.createGain();
  send.gain.value = 0.25;
  gain.connect(send).connect(bus.reverbSend);
  osc.start(t);
  osc.stop(t + 0.08);
}

function rhodesChord(bus: Bus, t: number, notes: number[], length: number, level: number) {
  const { ctx } = bus;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(level * 0.35, t + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  lp.connect(gain);
  gain.connect(bus.out);
  const send = ctx.createGain();
  send.gain.value = 0.55;
  gain.connect(send).connect(bus.reverbSend);

  notes.forEach((n, i) => {
    const f = midi(n);
    // Sine body + a quiet bell partial an octave up gives the electric-piano tone.
    [
      { type: 'sine' as OscillatorType, mult: 1, amp: 1, detune: i % 2 ? 4 : -4 },
      { type: 'triangle' as OscillatorType, mult: 2, amp: 0.3, detune: 0 },
    ].forEach((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.value = f * p.mult;
      osc.detune.value = p.detune;
      g.gain.value = p.amp / notes.length;
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(t + length + 0.05);
    });
  });
}

/** Schedules everything that happens on one 16th step of the loop. */
function scheduleStep(bus: Bus, step: number, time: number) {
  const s = step % LOOP_STEPS;
  const bar = Math.floor(s / STEPS_PER_BAR);
  const inBar = s % STEPS_PER_BAR;
  const { root, chord } = PROGRESSION[bar];
  const t = time + (inBar % 2 === 1 ? SWING * STEP : 0);

  // Kick: soft four-on-the-floor
  if (inBar % 4 === 0) kick(bus, t, inBar === 0 ? 0.7 : 0.5);

  // Log drum, with a fill on the last bar of the loop
  const pattern = bar === BARS - 1 ? LOG_FILL : LOG_PATTERN;
  if (pattern[inBar] !== undefined) {
    let note = root + pattern[inBar];
    while (note > 50) note -= 12;
    while (note < 38) note += 12;
    logDrum(bus, t, note, inBar === 0 ? 0.5 : 0.4);
  }

  // Claps on the backbeat
  if (inBar === 4 || inBar === 12) clap(bus, t, 0.75);

  // Shakers on every 16th, accenting the off-beats
  noiseHit(bus, t, {
    type: 'highpass',
    freq: 7500,
    level: SHAKER_ACCENT[inBar % 4] * 0.75,
    decay: 0.045,
  });

  // Woodblock percs
  if (PERC_STEPS.has(inBar)) woodblock(bus, t, inBar === 7 ? 1180 : 880, 0.2);

  // Chord stabs
  if (STAB_STEPS[inBar] !== undefined) {
    rhodesChord(bus, t, chord, STAB_STEPS[inBar], inBar === 0 ? 0.75 : 0.55);
  }
}

/** Renders `bars` of the groove offline (used for previews/tests). */
export async function renderGroove(bars = 8, sampleRate = 44100): Promise<AudioBuffer> {
  const seconds = bars * STEPS_PER_BAR * STEP + 1.5;
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const bus = createBus(ctx, ctx.destination);
  for (let i = 0; i < bars * STEPS_PER_BAR; i++) scheduleStep(bus, i, 0.05 + i * STEP);
  return ctx.startRendering();
}

export class RecapSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: Bus | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private step = 0;
  private nextTime = 0;
  private playing = false;
  private unlockCleanup: (() => void) | null = null;

  public get isPlaying(): boolean {
    return this.playing;
  }

  public start(): void {
    if (this.playing || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);
      this.bus = createBus(this.ctx, this.master);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
      this.resumeOnFirstGesture();
    }

    const ctx = this.ctx;
    const master = this.master!;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0.8, now + 1.2); // fade in

    this.playing = true;
    this.step = 0;
    this.nextTime = now + 0.06;

    // Look-ahead scheduler: wake every 25 ms, schedule anything due in the next 120 ms.
    const schedule = () => {
      if (!this.playing || !this.bus) return;
      while (this.nextTime < ctx.currentTime + 0.12) {
        scheduleStep(this.bus, this.step, this.nextTime);
        this.nextTime += STEP;
        this.step += 1;
      }
    };
    schedule();
    this.timer = setInterval(schedule, 25);
  }

  /**
   * Browsers keep audio muted until the visitor interacts with the page. When autoplay was
   * blocked, start the sound on the first tap, click or key press instead.
   *
   * Only events that count as a real tap unlock audio: on phones that's the finger lifting
   * (touchend / pointerup / click), not it landing (pointerdown), which is refused. So we
   * keep listening until the sound is actually running, rather than giving up after the
   * first event. iPhones also want a sound started inside the tap, hence the silent blip.
   */
  private resumeOnFirstGesture(): void {
    if (this.unlockCleanup || typeof window === 'undefined') return;
    const events = ['touchend', 'pointerup', 'click', 'keydown'] as const;
    const unlock = () => {
      const ctx = this.ctx;
      if (!this.playing || !ctx) {
        this.unlockCleanup?.();
        return;
      }
      try {
        const blip = ctx.createBufferSource();
        blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        blip.connect(ctx.destination);
        blip.start(0);
      } catch {
        // Not needed outside Safari; never let it break the tap.
      }
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') this.unlockCleanup?.();
        })
        .catch(() => {});
    };
    events.forEach((e) => window.addEventListener(e, unlock, { capture: true }));
    this.unlockCleanup = () => {
      events.forEach((e) => window.removeEventListener(e, unlock, { capture: true }));
      this.unlockCleanup = null;
    };
  }

  public stop(): void {
    this.playing = false;
    this.unlockCleanup?.();
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0, now + 0.4); // fade out
    }
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
    } else {
      this.start();
    }
    return this.playing;
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
      this.bus = null;
    }
  }
}
