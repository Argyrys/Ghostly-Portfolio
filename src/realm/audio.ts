// Procedural atmospheric audio — no assets, muted until the visitor opts in.

export class RealmAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  enabled = false;
  volume = 0.75;

  /** Must be called from a user gesture. Safe to call repeatedly. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.master = master;

    this.buildAmbient();
    this.applyGain();
  }

  private buildAmbient() {
    const ctx = this.ctx!;
    const amb = ctx.createGain();
    amb.gain.value = 0.5;
    amb.connect(this.master!);

    // Deep supernatural drone — two detuned sines + a filtered saw.
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 320;
    droneFilter.Q.value = 0.6;
    droneFilter.connect(amb);

    for (const [freq, detune, gain] of [
      [55, -4, 0.16],
      [82.4, 5, 0.1],
      [110, 0, 0.05],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = freq === 110 ? "sawtooth" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g).connect(droneFilter);
      osc.start();
      this.nodes.push(osc);
    }

    // Slow amplitude breathing on the drone.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.14;
    lfo.connect(lfoGain).connect(amb.gain);
    lfo.start();
    this.nodes.push(lfo);

    // Spectral wind — filtered looping noise.
    const noise = this.makeNoiseBuffer(ctx, 3);
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 620;
    band.Q.value = 0.35;
    const wind = ctx.createGain();
    wind.gain.value = 0.05;
    src.connect(band).connect(wind).connect(this.master!);
    src.start();
    this.nodes.push(src);

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.045;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 0.035;
    windLfo.connect(windLfoGain).connect(wind.gain);
    windLfo.start();
  }

  private makeNoiseBuffer(ctx: AudioContext, seconds: number) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.97 + white * 0.03; // soft pink-ish wind
      data[i] = last * 3;
    }
    return buffer;
  }

  private applyGain() {
    if (!this.master || !this.ctx) return;
    const target = this.enabled ? this.volume : 0;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) this.init();
    this.applyGain();
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    this.applyGain();
  }

  private env(node: AudioNode, peak: number, attack: number, decay: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    node.connect(g).connect(this.master!);
    return { g, stop: t + attack + decay + 0.05 };
  }

  /** Portal activation — noise sweep + rising tone. */
  portal() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.9);
    const { g, stop } = this.env(osc, 0.16, 0.06, 1.1);
    osc.start(t);
    osc.stop(stop);
    void g;

    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, 1.4);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 1);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.12, t + 0.18);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
    noise.connect(bp).connect(ng).connect(this.master!);
    noise.start(t);
    noise.stop(t + 1.35);
  }

  /** Soft interaction blip. */
  ui(pitch = 880) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = pitch;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Wraith's Call — shimmering ascending chime + swell. */
  call() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [660, 880, 1174.7, 1568].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const start = t + i * 0.14;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.08, start + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(g).connect(this.master!);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  }

  /** Arrival resonance — low warm pulse. */
  arrive() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(g).connect(this.master!);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  dispose() {
    this.nodes.forEach((n) => {
      const maybe = n as OscillatorNode & AudioBufferSourceNode;
      try {
        maybe.stop?.();
      } catch {
        /* already stopped */
      }
      try {
        n.disconnect();
      } catch {
        /* noop */
      }
    });
    this.nodes = [];
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
  }
}

export const realmAudio = new RealmAudio();
