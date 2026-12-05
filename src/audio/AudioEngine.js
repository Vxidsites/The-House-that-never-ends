// Fully procedural sound: every effect, ambience bed and music layer is synthesised
// with the Web Audio API at runtime, so the game ships with no audio files.
import { clamp } from '../core/util.js';

export class AudioEngine {
  constructor(game) {
    this.game = game;
    this.ctx = null;
    this.loops = {};
    this.ambKind = null;
    this.ambTimer = 0;
    this.tension = 0;
    this.chase = false;
    this.alarmNodes = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    const g = () => ctx.createGain();
    this.master = g(); this.sfx = g(); this.music = g(); this.amb = g(); this.voice = g();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    this.sfx.connect(this.master); this.amb.connect(this.sfx);
    this.music.connect(this.master); this.voice.connect(this.master);
    this.master.connect(comp); comp.connect(ctx.destination);

    // Shared noise buffers.
    const len = ctx.sampleRate * 2;
    this.white = ctx.createBuffer(1, len, ctx.sampleRate);
    this.brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = this.white.getChannelData(0), b = this.brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      w[i] = Math.random() * 2 - 1;
      last = (last + 0.02 * w[i]) / 1.02;
      b[i] = last * 3.5;
    }
    this.applyVolumes();
    this.game.settings.onChange(() => this.applyVolumes());
    this._buildMusic();
  }

  get ready() { return !!this.ctx; }
  get t() { return this.ctx.currentTime; }

  applyVolumes() {
    if (!this.ctx) return;
    const s = this.game.settings.data;
    this.master.gain.value = s.master;
    this.music.gain.value = s.music * 0.9;
    this.sfx.gain.value = s.sfx;
    this.amb.gain.value = 0.75;
    this.voice.gain.value = s.voice;
  }

  updateListener(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener;
    const p = cam.getWorldPosition(this._v || (this._v = cam.position.clone()));
    const f = cam.getWorldDirection(this._f || (this._f = cam.position.clone()));
    if (L.positionX) {
      const t = this.t;
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(f.x, t, 0.02); L.forwardY.setTargetAtTime(f.y, t, 0.02); L.forwardZ.setTargetAtTime(f.z, t, 0.02);
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(f.x, f.y, f.z, 0, 1, 0);
    }
  }

  // Output chain: gain -> (occlusion lowpass) -> (panner) -> bus
  _out(vol, opts = {}) {
    const ctx = this.ctx;
    const gn = ctx.createGain();
    gn.gain.value = vol;
    let node = gn;
    if (opts.occluded) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 520;
      node.connect(lp); node = lp;
      gn.gain.value = vol * 0.7;
    }
    if (opts.pos) {
      const p = ctx.createPanner();
      p.panningModel = 'HRTF';
      p.distanceModel = 'inverse';
      p.refDistance = opts.ref || 1.6;
      p.rolloffFactor = opts.rolloff || 1.3;
      p.maxDistance = 80;
      if (p.positionX) { p.positionX.value = opts.pos.x; p.positionY.value = opts.pos.y ?? 1; p.positionZ.value = opts.pos.z; }
      else p.setPosition(opts.pos.x, opts.pos.y ?? 1, opts.pos.z);
      node.connect(p); node = p;
    }
    node.connect(opts.bus || this.sfx);
    return gn;
  }

  burst({ type = 'lowpass', freq = 1000, Q = 1, dur = 0.1, vol = 0.5, attack = 0.003, brown = false, sweep = null, when = 0, ...opts }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.t + when;
    const src = ctx.createBufferSource();
    src.buffer = brown ? this.brown : this.white;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = Q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(20, sweep), t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(1, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(env); env.connect(this._out(vol, opts));
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
  }

  tone({ wave = 'sine', freq = 440, freqEnd = null, dur = 0.2, vol = 0.3, attack = 0.005, when = 0, filter = null, vibrato = 0, ...opts }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.t + when;
    const o = ctx.createOscillator();
    o.type = wave; o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), t + dur);
    if (vibrato) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = 7 + Math.random() * 6; lg.gain.value = vibrato;
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(1, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter;
      o.connect(f); node = f;
    }
    node.connect(env); env.connect(this._out(vol, opts));
    o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- named effects ----------
  play(name, opts = {}) {
    if (!this.ctx) return;
    const v = opts.vol ?? 1;
    const o = { ...opts };
    delete o.vol;
    switch (name) {
      case 'step_wood':
        this.burst({ freq: 700, dur: 0.09, vol: 0.32 * v, ...o });
        this.tone({ freq: 95, freqEnd: 55, dur: 0.08, vol: 0.35 * v, ...o });
        if (Math.random() < 0.08) this.tone({ wave: 'sawtooth', freq: 160, freqEnd: 210, dur: 0.4, vol: 0.05 * v, filter: 600, vibrato: 8, when: 0.05, ...o });
        break;
      case 'step_carpet': this.burst({ freq: 420, dur: 0.1, vol: 0.22 * v, ...o }); break;
      case 'step_tile':
        this.burst({ type: 'bandpass', freq: 3200, Q: 2, dur: 0.05, vol: 0.4 * v, ...o });
        this.tone({ freq: 140, freqEnd: 90, dur: 0.05, vol: 0.2 * v, ...o });
        break;
      case 'step_concrete':
        this.burst({ type: 'bandpass', freq: 1300, Q: 0.7, dur: 0.08, vol: 0.45 * v, ...o });
        this.burst({ type: 'highpass', freq: 4000, dur: 0.03, vol: 0.12 * v, ...o });
        break;
      case 'step_gravel':
        for (let i = 0; i < 4; i++) this.burst({ type: 'bandpass', freq: 2200 + Math.random() * 1600, Q: 1.5, dur: 0.04, vol: 0.22 * v, when: i * 0.018, ...o });
        break;
      case 'step_mud':
        this.burst({ freq: 380, dur: 0.16, vol: 0.4 * v, sweep: 900, ...o });
        this.burst({ type: 'bandpass', freq: 1500, Q: 4, dur: 0.06, vol: 0.12 * v, when: 0.08, ...o });
        break;
      case 'step_metal':
        this.burst({ type: 'bandpass', freq: 2400, Q: 3, dur: 0.06, vol: 0.35 * v, ...o });
        this.tone({ wave: 'triangle', freq: 410 + Math.random() * 60, dur: 0.22, vol: 0.06 * v, ...o });
        break;
      case 'step_heavy':
        this.burst({ freq: 380, dur: 0.12, vol: 0.55 * v, ...o });
        this.tone({ freq: 70, freqEnd: 42, dur: 0.12, vol: 0.6 * v, ...o });
        break;
      case 'door_open':
        this.tone({ wave: 'sawtooth', freq: 190, freqEnd: 260, dur: 0.65, vol: 0.09 * v, filter: 900, vibrato: 14, ...o });
        this.burst({ type: 'bandpass', freq: 900, Q: 2, dur: 0.12, vol: 0.25 * v, ...o });
        break;
      case 'door_close':
        this.tone({ freq: 80, freqEnd: 45, dur: 0.2, vol: 0.55 * v, ...o });
        this.burst({ freq: 600, dur: 0.12, vol: 0.4 * v, ...o });
        this.burst({ type: 'bandpass', freq: 2600, Q: 4, dur: 0.03, vol: 0.2 * v, when: 0.03, ...o });
        break;
      case 'locked':
        for (let i = 0; i < 3; i++) this.burst({ type: 'bandpass', freq: 1800 + i * 200, Q: 5, dur: 0.05, vol: 0.3 * v, when: i * 0.09, ...o });
        this.tone({ freq: 110, dur: 0.08, vol: 0.2 * v, when: 0.05, ...o });
        break;
      case 'unlock':
        this.burst({ type: 'bandpass', freq: 2600, Q: 6, dur: 0.04, vol: 0.4 * v, ...o });
        this.burst({ type: 'bandpass', freq: 1700, Q: 6, dur: 0.06, vol: 0.4 * v, when: 0.14, ...o });
        this.tone({ freq: 220, freqEnd: 140, dur: 0.1, vol: 0.2 * v, when: 0.14, ...o });
        break;
      case 'pickup':
        this.burst({ type: 'bandpass', freq: 1600, Q: 1, dur: 0.18, vol: 0.18 * v, sweep: 3200, ...o });
        this.tone({ wave: 'triangle', freq: 660, dur: 0.12, vol: 0.06 * v, when: 0.05 });
        break;
      case 'search':
        this.burst({ type: 'bandpass', freq: 700, Q: 1.2, dur: 0.45, vol: 0.3 * v, sweep: 1200, ...o });
        this.burst({ type: 'bandpass', freq: 2200, Q: 3, dur: 0.05, vol: 0.2 * v, when: 0.4, ...o });
        break;
      case 'paper':
        this.burst({ type: 'highpass', freq: 2500, dur: 0.25, vol: 0.18 * v, sweep: 6000, ...o });
        break;
      case 'beep': this.tone({ wave: 'square', freq: 1046, dur: 0.07, vol: 0.06 * v, filter: 3000, ...o }); break;
      case 'error':
        this.tone({ wave: 'square', freq: 196, dur: 0.35, vol: 0.09 * v, filter: 1200, ...o });
        this.tone({ wave: 'square', freq: 185, dur: 0.35, vol: 0.09 * v, filter: 1200, ...o });
        break;
      case 'success':
        this.tone({ wave: 'square', freq: 784, dur: 0.1, vol: 0.06 * v, filter: 2500, ...o });
        this.tone({ wave: 'square', freq: 1175, dur: 0.18, vol: 0.06 * v, filter: 2500, when: 0.1, ...o });
        break;
      case 'chime':
        [523, 659, 784].forEach((f, i) => this.tone({ wave: 'triangle', freq: f, dur: 1.1, vol: 0.06 * v, when: i * 0.09 }));
        break;
      case 'servo':
        this.tone({ wave: 'sawtooth', freq: 520, freqEnd: 880, dur: 0.45, vol: 0.05 * v, filter: 1800, ...o });
        this.burst({ type: 'bandpass', freq: 3000, Q: 8, dur: 0.4, vol: 0.05 * v, ...o });
        break;
      case 'spark':
        for (let i = 0; i < 6; i++) this.burst({ type: 'highpass', freq: 3000, dur: 0.03, vol: 0.35 * v, when: Math.random() * 0.35, ...o });
        this.tone({ wave: 'sawtooth', freq: 120, freqEnd: 60, dur: 0.4, vol: 0.12 * v, ...o });
        break;
      case 'clunk':
        this.tone({ freq: 60, freqEnd: 35, dur: 0.35, vol: 0.8 * v, ...o });
        this.burst({ freq: 900, dur: 0.18, vol: 0.5 * v, ...o });
        break;
      case 'floodlight':
        this.tone({ freq: 50, freqEnd: 30, dur: 0.6, vol: 0.9 * v, ...o });
        this.burst({ freq: 1200, dur: 0.25, vol: 0.6 * v, ...o });
        this.tone({ wave: 'sawtooth', freq: 100, dur: 1.4, vol: 0.06 * v, filter: 500, when: 0.1, ...o });
        break;
      case 'gate':
        [180, 271, 397, 523].forEach((f, i) => this.tone({ wave: 'triangle', freq: f * (0.98 + Math.random() * 0.04), dur: 1.6 - i * 0.2, vol: 0.12 * v, ...o }));
        this.burst({ freq: 800, dur: 0.3, vol: 0.5 * v, ...o });
        this.burst({ brown: true, freq: 200, dur: 1.4, vol: 0.4 * v, ...o });
        break;
      case 'grind':
        this.burst({ brown: true, freq: 140, dur: 2.4, vol: 1.1 * v, attack: 0.3, ...o });
        this.burst({ type: 'bandpass', freq: 500, Q: 2, dur: 2.2, vol: 0.25 * v, attack: 0.4, ...o });
        this.tone({ wave: 'sawtooth', freq: 38, dur: 2.3, vol: 0.18 * v, filter: 200, attack: 0.3, ...o });
        break;
      case 'clatter':
        for (let i = 0; i < 9; i++) this.tone({ wave: 'triangle', freq: 600 + Math.random() * 1800, dur: 0.15 + Math.random() * 0.2, vol: 0.12 * v, when: i * 0.05 + Math.random() * 0.04, ...o });
        this.burst({ type: 'highpass', freq: 2000, dur: 0.5, vol: 0.3 * v, ...o });
        break;
      case 'plate':
        this.burst({ type: 'bandpass', freq: 1200, Q: 3, dur: 0.08, vol: 0.4 * v, ...o });
        this.tone({ freq: 90, freqEnd: 60, dur: 0.15, vol: 0.4 * v, ...o });
        break;
      case 'buzzer':
        this.tone({ wave: 'sawtooth', freq: 110, dur: 0.9, vol: 0.12 * v, filter: 900, ...o });
        this.tone({ wave: 'sawtooth', freq: 116, dur: 0.9, vol: 0.12 * v, filter: 900, ...o });
        break;
      case 'static':
        this.burst({ type: 'highpass', freq: 1800, dur: opts.dur || 0.45, vol: 0.12 * v, attack: 0.02, bus: this.voice });
        break;
      case 'stinger':
        [55, 58.3, 82.4, 116.5].forEach((f) => this.tone({ wave: 'sawtooth', freq: f, dur: 3.5, vol: 0.09 * v, filter: 700, attack: 0.02, bus: this.music }));
        this.burst({ brown: true, freq: 300, dur: 2.5, vol: 0.6 * v, bus: this.music });
        break;
      case 'heartbeat':
        this.tone({ freq: 55, freqEnd: 38, dur: 0.14, vol: 0.5 * v, bus: this.music });
        this.tone({ freq: 50, freqEnd: 35, dur: 0.16, vol: 0.35 * v, when: 0.22, bus: this.music });
        break;
      case 'breath':
        this.burst({ type: 'bandpass', freq: 900, Q: 0.7, dur: 0.9, vol: 0.12 * v, attack: 0.3, ...o });
        break;
      case 'creak':
        this.tone({ wave: 'sawtooth', freq: 90 + Math.random() * 80, freqEnd: 70 + Math.random() * 120, dur: 0.6 + Math.random() * 0.8, vol: 0.05 * v, filter: 500, vibrato: 10, ...o });
        break;
      case 'knock':
        for (let i = 0; i < (opts.n || 3); i++) this.tone({ freq: 120, freqEnd: 70, dur: 0.1, vol: 0.45 * v, when: i * 0.28, ...o });
        break;
      case 'whisper':
        for (let i = 0; i < 5; i++) this.burst({ type: 'bandpass', freq: 2500 + Math.random() * 2000, Q: 6, dur: 0.18, vol: 0.08 * v, when: i * 0.16, ...o });
        break;
      case 'drip': this.tone({ freq: 1500, freqEnd: 700, dur: 0.07, vol: 0.06 * v, ...o }); break;
      case 'clank':
        [210, 317, 488].forEach((f) => this.tone({ wave: 'triangle', freq: f, dur: 1.2, vol: 0.08 * v, ...o }));
        this.burst({ freq: 600, dur: 0.2, vol: 0.3 * v, ...o });
        break;
      case 'steam': this.burst({ type: 'highpass', freq: 1500, dur: 2.2, vol: 0.5 * v, attack: 0.05, ...o }); break;
      case 'capture':
        this.tone({ wave: 'sawtooth', freq: 70, freqEnd: 35, dur: 2, vol: 0.4, filter: 900, bus: this.music });
        this.burst({ brown: true, freq: 600, dur: 1.5, vol: 1, bus: this.music });
        this.tone({ wave: 'square', freq: 1200, freqEnd: 200, dur: 0.6, vol: 0.05, filter: 3000, bus: this.music });
        break;
      case 'elevator':
        this.tone({ wave: 'sawtooth', freq: 45, dur: 5, vol: 0.15, filter: 220, attack: 0.5, ...o });
        this.burst({ brown: true, freq: 250, dur: 5, vol: 0.5, attack: 0.6, ...o });
        break;
      case 'grab':
        this.burst({ type: 'bandpass', freq: 600, Q: 0.8, dur: 0.25, vol: 0.9 * v, sweep: 200 });
        this.tone({ freq: 90, freqEnd: 50, dur: 0.2, vol: 0.7 * v });
        this.burst({ type: 'bandpass', freq: 1100, Q: 1.2, dur: 0.35, vol: 0.35 * v, when: 0.05 });
        break;
      case 'knife_draw':
        this.burst({ type: 'highpass', freq: 5000, dur: 0.45, vol: 0.35 * v, sweep: 9000, attack: 0.04 });
        this.tone({ wave: 'sine', freq: 3150, dur: 0.9, vol: 0.05 * v, when: 0.05 });
        this.tone({ wave: 'sine', freq: 4720, dur: 0.7, vol: 0.03 * v, when: 0.05 });
        break;
      case 'stab':
        this.tone({ freq: 70, freqEnd: 30, dur: 0.35, vol: 1.2 * v, bus: this.music });
        this.burst({ brown: true, freq: 700, dur: 0.3, vol: 1.4 * v, bus: this.music });
        this.burst({ type: 'bandpass', freq: 380, Q: 3, dur: 0.22, vol: 0.9 * v, sweep: 160, when: 0.03, bus: this.music });
        this.burst({ type: 'bandpass', freq: 1800, Q: 6, dur: 0.12, vol: 0.4 * v, when: 0.06, bus: this.music });
        break;
      case 'gasp':
        this.burst({ type: 'bandpass', freq: 1300, Q: 1.4, dur: 0.5, vol: 0.5 * v, attack: 0.02, sweep: 700, bus: this.music });
        this.burst({ type: 'bandpass', freq: 700, Q: 2, dur: 1.4, vol: 0.25 * v, attack: 0.4, when: 0.7, bus: this.music });
        break;
      case 'tv':
        this.burst({ type: 'highpass', freq: 3000, dur: 1.2, vol: 0.06 * v, attack: 0.01, ...o });
        break;
      default:
        break;
    }
  }

  footstep(surface, vol, opts = {}) {
    const map = { wood: 'step_wood', carpet: 'step_carpet', tile: 'step_tile', concrete: 'step_concrete', gravel: 'step_gravel', mud: 'step_mud', metal: 'step_metal' };
    this.play(map[surface] || 'step_concrete', { vol, ...opts });
  }

  // ---------- ambience ----------
  setAmbience(kind) {
    if (!this.ctx || this.ambKind === kind) return;
    this.ambKind = kind;
    const old = this.loops.amb;
    if (old) {
      old.gain.gain.setTargetAtTime(0, this.t, 0.8);
      setTimeout(() => old.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }), 3000);
    }
    if (!kind) { this.loops.amb = null; return; }
    const ctx = this.ctx;
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(this.amb);
    gain.gain.setTargetAtTime(1, this.t, 1.5);
    const nodes = [];
    const noise = (buf, type, f, q, vol) => {
      const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = vol;
      s.connect(fl); fl.connect(g); g.connect(gain); s.start(); nodes.push(s);
      return { s, fl, g };
    };
    const osc = (type, f, vol, filt) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = vol;
      if (filt) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filt; o.connect(fl); fl.connect(g); }
      else o.connect(g);
      g.connect(gain); o.start(); nodes.push(o);
      return { o, g };
    };
    const lfo = (target, rate, depth) => {
      const l = ctx.createOscillator(); l.frequency.value = rate;
      const g = ctx.createGain(); g.gain.value = depth;
      l.connect(g); g.connect(target); l.start(); nodes.push(l);
    };
    if (kind === 'house') {
      noise(this.brown, 'lowpass', 180, 0.5, 0.25);
      osc('sine', 55, 0.02);
    } else if (kind === 'outdoor' || kind === 'maze') {
      const w = noise(this.white, 'bandpass', 380, 0.6, 0.16);
      lfo(w.fl.frequency, 0.07, 180); lfo(w.g.gain, 0.11, 0.08);
      noise(this.brown, 'lowpass', 120, 0.5, 0.4);
      if (kind === 'maze') osc('sawtooth', 41, 0.025, 120);
    } else if (kind === 'facility') {
      osc('sine', 50, 0.05); osc('sine', 100, 0.025); osc('sawtooth', 120, 0.008, 400);
      noise(this.white, 'lowpass', 700, 0.4, 0.06);
    } else if (kind === 'core') {
      osc('sine', 36, 0.09); osc('sawtooth', 72.5, 0.02, 220);
      const w = noise(this.brown, 'lowpass', 200, 0.5, 0.4); lfo(w.g.gain, 0.05, 0.2);
    }
    this.loops.amb = { gain, nodes };
  }

  // Random one-shot events layered on the ambience bed.
  updateAmbience(dt, listenerPos) {
    if (!this.ctx || !this.ambKind) return;
    this.ambTimer -= dt;
    if (this.ambTimer > 0) return;
    this.ambTimer = 4 + Math.random() * 9;
    const away = (d) => {
      const a = Math.random() * Math.PI * 2;
      return { x: listenerPos.x + Math.cos(a) * d, y: 1 + Math.random() * 2, z: listenerPos.z + Math.sin(a) * d };
    };
    const k = this.ambKind, r = Math.random();
    if (k === 'house') {
      if (r < 0.45) this.play('creak', { pos: away(4 + Math.random() * 6) });
      else if (r < 0.6) this.play('knock', { pos: away(6), n: 2, vol: 0.3, occluded: true });
      else if (r < 0.75) this.play('whisper', { pos: away(3), vol: 0.6 });
      else this.play('drip', { pos: away(3) });
    } else if (k === 'maze' || k === 'outdoor') {
      if (r < 0.4) this.play('clank', { pos: away(30), vol: 0.5 });
      else if (r < 0.6) this.tone({ wave: 'sawtooth', freq: 900, freqEnd: 600, dur: 0.3, vol: 0.02, filter: 2000, pos: away(25) });
      else if (r < 0.75) this.play('knock', { pos: away(20), n: 4, vol: 0.4 });
    } else if (k === 'facility') {
      if (r < 0.5) this.play('drip', { pos: away(4) });
      else if (r < 0.7) this.play('clank', { pos: away(15), vol: 0.35 });
      else if (r < 0.85) this.play('whisper', { pos: away(5), vol: 0.5 });
    } else if (k === 'core') {
      if (r < 0.5) this.play('clank', { pos: away(20), vol: 0.4 });
    }
  }

  // ---------- music ----------
  _buildMusic() {
    const ctx = this.ctx;
    // Tension drone
    const tg = ctx.createGain(); tg.gain.value = 0; tg.connect(this.music);
    const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 200; tf.connect(tg);
    [55, 58.27, 82.41].forEach((f) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = Math.random() * 10; o.connect(tf); o.start(); });
    // Chase layer: pulsing low end + dissonant high pair
    const cg = ctx.createGain(); cg.gain.value = 0; cg.connect(this.music);
    const pulse = ctx.createGain(); pulse.gain.value = 0.5; pulse.connect(cg);
    const lo = ctx.createOscillator(); lo.type = 'square'; lo.frequency.value = 41.2;
    const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 160;
    lo.connect(lf); lf.connect(pulse); lo.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 2.3; const lfg = ctx.createGain(); lfg.gain.value = 0.5;
    lfo.connect(lfg); lfg.connect(pulse.gain); lfo.start();
    [880, 932.3].forEach((f) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = 0.05; o.connect(g); g.connect(cg); o.start(); });
    this.musicNodes = { tg, tf, cg };
  }

  setTension(v) {
    if (!this.ctx || !Number.isFinite(v)) return;
    this.tension = clamp(v, 0, 1);
    const m = this.musicNodes;
    m.tg.gain.setTargetAtTime(0.02 + this.tension * 0.12, this.t, 1.2);
    m.tf.frequency.setTargetAtTime(160 + this.tension * 1000, this.t, 1.2);
  }

  setChase(on) {
    if (!this.ctx || this.chase === on) return;
    this.chase = on;
    this.musicNodes.cg.gain.setTargetAtTime(on ? 0.35 : 0, this.t, on ? 0.2 : 1.8);
  }

  alarm(on, pos) {
    if (!this.ctx) return;
    if (on && !this.alarmNodes) {
      const ctx = this.ctx;
      const o = ctx.createOscillator(); o.type = 'square';
      const l = ctx.createOscillator(); l.type = 'square'; l.frequency.value = 1.6;
      const lg = ctx.createGain(); lg.gain.value = 160; l.connect(lg); lg.connect(o.frequency);
      o.frequency.value = 620;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
      o.connect(f); f.connect(this._out(0.05, pos ? { pos, ref: 8, rolloff: 0.4 } : {}));
      o.start(); l.start();
      this.alarmNodes = [o, l];
    } else if (!on && this.alarmNodes) {
      this.alarmNodes.forEach((n) => n.stop());
      this.alarmNodes = null;
    }
  }

  stopAll() {
    this.setChase(false);
    this.alarm(false);
    this.setTension(0);
  }
}
