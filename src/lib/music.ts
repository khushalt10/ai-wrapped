/**
 * A small generative soundtrack built on Web Audio — original music, no audio files, no licensing.
 * 120 BPM (one bar = 2s), chords vi–IV–I–V in C, with energy levels that layer in instruments
 * and a riser → drop used for the big reveal.
 */

const BPM = 120;
const STEP = 60 / BPM / 4; // 16th note
const BAR = STEP * 16;

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const CHORDS = [
  { pad: [57, 60, 64, 67], bass: 33 }, // Am7
  { pad: [53, 57, 60, 64], bass: 29 }, // Fmaj7
  { pad: [55, 60, 64, 71], bass: 36 }, // Cmaj7
  { pad: [55, 59, 62, 64], bass: 31 }, // G6
];

const ARP = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, 2];
const BASS_STEPS = new Set([0, 3, 6, 8, 11, 14]);

// energy per slide id: 0 pad only · 1 +kick/bass · 2 +hats/arp · 3 +claps, full
const SECTIONS: Record<string, { energy: number; cutoff: number }> = {
  intro: { energy: 0, cutoff: 900 },
  convs: { energy: 1, cutoff: 2200 },
  words: { energy: 2, cutoff: 3000 },
  sources: { energy: 2, cutoff: 3200 },
  topics: { energy: 3, cutoff: 5000 },
  hours: { energy: 2, cutoff: 2600 },
  day: { energy: 3, cutoff: 5000 },
  months: { energy: 2, cutoff: 3200 },
  polite: { energy: 1, cutoff: 2400 },
  age: { energy: 2, cutoff: 3600 },
  longest: { energy: 1, cutoff: 1800 },
  animal: { energy: 3, cutoff: 5500 },
  oops: { energy: 1, cutoff: 1600 },
  rogue: { energy: 2, cutoff: 4200 },
  compat: { energy: 3, cutoff: 6000 },
  summary: { energy: 2, cutoff: 3500 },
};

const MUTE_KEY = 'ai-wrapped-muted';

class Music {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private tone!: BiquadFilterNode; // global "muffle" filter
  private padFilter!: BiquadFilterNode;
  private reverb!: ConvolverNode;
  private delay!: DelayNode;
  private duck!: GainNode; // sidechain-style pump on pad + bass
  private noise!: AudioBuffer;
  private timer: number | undefined;
  private nextTime = 0;
  private step = 0;
  private energy = 0;
  private pendingEnergy: number | null = null;
  muted = false;
  private listeners = new Set<() => void>();

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      /* storage unavailable */
    }
  }

  /** true when the browser is still blocking audio until a tap */
  get blocked() {
    return !!this.ctx && this.ctx.state !== 'running';
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    this.listeners.forEach((f) => f());
  }

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    ctx.onstatechange = () => this.emit();

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 18000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(this.tone).connect(comp).connect(ctx.destination);

    // reverb from a synthetic decaying-noise impulse
    this.reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.reverb.buffer = ir;
    const verbGain = ctx.createGain();
    verbGain.gain.value = 0.35;
    this.reverb.connect(verbGain).connect(this.master);

    // dotted-8th echo for the arp
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    this.delay.connect(fb).connect(this.delay);
    this.delay.connect(wet).connect(this.master);

    this.duck = ctx.createGain();
    this.duck.connect(this.master);

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 900;
    this.padFilter.Q.value = 0.7;
    this.padFilter.connect(this.duck);
    this.padFilter.connect(this.reverb);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx || this.timer === undefined) return;
      if (document.hidden) this.ctx.suspend();
      else if (!this.muted) this.ctx.resume();
    });
  }

  start() {
    this.init();
    const ctx = this.ctx!;
    if (!this.muted) ctx.resume().catch(() => {});
    if (this.timer !== undefined) return;
    this.step = 0;
    this.energy = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.fadeTo(this.muted ? 0 : 0.55, 1.5);
    this.timer = window.setInterval(() => this.schedule(), 25);
    this.emit();
  }

  /** call from a pointer/key event so browsers allow audio */
  unlock() {
    if (this.ctx && !this.muted && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  stop() {
    if (!this.ctx || this.timer === undefined) return;
    this.fadeTo(0, 0.8);
    const t = this.timer;
    this.timer = undefined;
    setTimeout(() => {
      window.clearInterval(t);
      if (this.timer === undefined) this.ctx?.suspend();
    }, 900);
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (this.ctx) {
      if (m) {
        this.fadeTo(0, 0.3);
      } else {
        this.ctx.resume().catch(() => {});
        this.fadeTo(0.55, 0.5);
      }
    }
    this.emit();
  }

  /** underwater effect while the story is held/paused */
  muffle(on: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone.frequency.cancelScheduledValues(t);
    this.tone.frequency.setTargetAtTime(on ? 500 : 18000, t, on ? 0.08 : 0.15);
  }

  section(id: string) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (id === 'arche') {
      // cut drums, build a 2s riser, then drop exactly when the personality appears
      this.energy = 0;
      this.pendingEnergy = null;
      this.padFilter.frequency.cancelScheduledValues(t);
      this.padFilter.frequency.setValueAtTime(this.padFilter.frequency.value, t);
      this.padFilter.frequency.exponentialRampToValueAtTime(400, t + 0.3);
      this.padFilter.frequency.exponentialRampToValueAtTime(6000, t + 2);
      this.riser(t, 2);
      this.nextTime = t + 2;
      this.step = 0;
      this.impact(t + 2);
      this.pendingEnergy = 3;
      return;
    }
    const s = SECTIONS[id] ?? SECTIONS.summary;
    this.padFilter.frequency.cancelScheduledValues(t);
    this.padFilter.frequency.setTargetAtTime(s.cutoff, t, id === 'intro' ? 1.5 : 0.4);
    if (id === 'intro') {
      this.energy = 0;
      this.pendingEnergy = null;
    } else {
      this.pendingEnergy = s.energy; // applied on the next bar so changes land on the beat
    }
  }

  private fadeTo(v: number, secs: number) {
    const ctx = this.ctx!;
    const g = this.master.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(v, ctx.currentTime + secs);
  }

  private schedule() {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(step: number, t: number) {
    const s16 = step % 16;
    if (s16 === 0 && this.pendingEnergy !== null) {
      this.energy = this.pendingEnergy;
      this.pendingEnergy = null;
    }
    const chord = CHORDS[Math.floor(step / 16) % 4];
    const e = this.energy;

    if (s16 === 0) this.pad(chord.pad, t);
    if (e >= 1) {
      const fourFloor = e >= 2;
      if (s16 % 4 === 0 && (fourFloor || s16 % 8 === 0)) this.kick(t);
      if (BASS_STEPS.has(s16)) this.bass(chord.bass + (s16 === 14 ? 12 : 0), t);
    }
    if (e >= 2) {
      if (s16 % 4 === 2) this.hat(t, 0.16, 0.09);
      else if (e >= 3 && s16 % 2 === 1) this.hat(t, 0.05, 0.03);
      this.pluck(chord.pad[ARP[s16]] + 12, t, s16 % 4 === 0 ? 0.12 : 0.07);
    }
    if (e >= 3 && (s16 === 4 || s16 === 12)) this.clap(t);
  }

  /* ---------- instruments ---------- */
  private pad(notes: number[], t: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.5);
    g.gain.setValueAtTime(0.07, t + BAR - 0.1);
    g.gain.linearRampToValueAtTime(0, t + BAR + 0.6);
    g.connect(this.padFilter);
    for (const n of notes) {
      for (const det of [-8, 8]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = det;
        o.connect(g);
        o.start(t);
        o.stop(t + BAR + 0.7);
      }
    }
  }

  private bass(note: number, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = midi(note);
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = midi(note);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 2.6);
    o.connect(g);
    sub.connect(g);
    g.connect(this.duck);
    o.start(t);
    sub.start(t);
    o.stop(t + STEP * 3);
    sub.stop(t + STEP * 3);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.4);
    // pump the pad/bass
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(0.35, t);
    this.duck.gain.linearRampToValueAtTime(1, t + 0.22);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, vol: number, len: number, dest: AudioNode = this.master) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + len + 0.02);
    return g;
  }

  private hat(t: number, vol: number, len: number) {
    this.noiseHit(t, 'highpass', 8000, vol, len);
  }

  private clap(t: number) {
    for (const d of [0, 0.012, 0.024]) this.noiseHit(t + d, 'bandpass', 1500, 0.28, 0.12);
    const g = this.noiseHit(t, 'bandpass', 1500, 0.1, 0.25, this.reverb);
    void g;
  }

  private pluck(note: number, t: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = midi(note);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(4000, t);
    f.frequency.exponentialRampToValueAtTime(600, t + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * 0.5, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(f).connect(g);
    g.connect(this.master);
    g.connect(this.delay);
    o.start(t);
    o.stop(t + 0.25);
  }

  private riser(t: number, len: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(9000, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + len - 0.02);
    g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(f).connect(g);
    g.connect(this.master);
    g.connect(this.reverb);
    src.start(t);
    src.stop(t + len + 0.05);
    // rising tone underneath
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(880, t + len);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.001, t);
    og.gain.exponentialRampToValueAtTime(0.06, t + len - 0.02);
    og.gain.linearRampToValueAtTime(0, t + len);
    o.connect(og).connect(this.reverb);
    o.start(t);
    o.stop(t + len + 0.05);
  }

  private impact(t: number) {
    const ctx = this.ctx!;
    this.kick(t);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 1.5);
    this.noiseHit(t, 'lowpass', 3000, 0.4, 1.2, this.reverb);
  }
}

export const music = new Music();
