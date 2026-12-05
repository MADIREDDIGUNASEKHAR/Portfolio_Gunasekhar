/**
 * Drive-mode sound, synthesised with the Web Audio API (no audio files):
 * - an electric-motor whine + tyre/road noise that rise with the car's speed
 * - a soft two-note chime when the car parks at a billboard
 *
 * Browsers only allow audio after a user gesture, so `start()` must be called from one (a click / key).
 */
export class DriveSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private whine: { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;
  private road: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private muted = true;

  /** Creates (or resumes) the audio graph and unmutes. Call from a user gesture. */
  start() {
    if (!this.ctx) this.build();
    this.muted = false;
    void this.ctx!.resume();
    this.master!.gain.setTargetAtTime(0.9, this.ctx!.currentTime, 0.15);
  }

  mute() {
    this.muted = true;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    // Suspend once faded, so nothing runs while muted.
    window.setTimeout(() => this.muted && void this.ctx?.suspend(), 300);
  }

  /** Pause / resume with the page's visibility without changing the mute choice. */
  setHidden(hidden: boolean) {
    if (!this.ctx || this.muted) return;
    void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  /** Feed the car's speed (0..1) every frame. */
  update(speed: number) {
    if (!this.ctx || this.muted || !this.whine || !this.road) return;
    const t = this.ctx.currentTime;
    const s = Math.min(1, Math.max(0, speed));
    this.whine.osc.frequency.setTargetAtTime(170 + 620 * s, t, 0.12);
    this.whine.osc2.frequency.setTargetAtTime(340 + 1240 * s, t, 0.12);
    this.whine.gain.gain.setTargetAtTime(0.004 + 0.05 * s, t, 0.15);
    this.road.gain.gain.setTargetAtTime(0.07 * s, t, 0.2);
    this.road.filter.frequency.setTargetAtTime(500 + 900 * s, t, 0.2);
  }

  /** Soft arrival chime (E5 then B5). */
  chime() {
    if (!this.ctx || this.muted || !this.master) return;
    const t = this.ctx.currentTime;
    [659.25, 987.77].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const at = t + i * 0.13;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.14, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
      osc.connect(gain).connect(this.master!);
      osc.start(at);
      osc.stop(at + 1);
    });
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }

  private build() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    // Electric-motor whine: a triangle plus a quieter octave, rounded off by a low-pass.
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2200;
    const whineGain = ctx.createGain();
    whineGain.gain.value = 0;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = 170;
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = 340;
    const octave = ctx.createGain();
    octave.gain.value = 0.35;
    osc.connect(whineGain);
    osc2.connect(octave).connect(whineGain);
    whineGain.connect(tone).connect(this.master);
    osc.start();
    osc2.start();
    this.whine = { osc, osc2, gain: whineGain };

    // Tyre / road noise: looped white noise through a low-pass that opens with speed.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 500;
    const roadGain = ctx.createGain();
    roadGain.gain.value = 0;
    noise.connect(filter).connect(roadGain).connect(this.master);
    noise.start();
    this.road = { gain: roadGain, filter };
  }
}
