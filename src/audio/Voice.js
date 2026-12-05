// Spoken lines + subtitles. Uses the browser speech synthesiser (original, generated
// at runtime) with per-character pitch/rate, and always drives the subtitle track.
const PROFILES = {
  voss: { pitch: 0.55, rate: 0.84, label: 'Voice' },
  mara: { pitch: 1.45, rate: 1.0, label: 'Girl' },
  tape: { pitch: 0.75, rate: 0.9, label: 'Recording' },
  child: { pitch: 1.75, rate: 0.95, label: 'Boy (recording)' },
  self: { label: '' },
};

export class Voice {
  constructor(game) {
    this.game = game;
    this.queue = [];
    this.current = null;
    this.synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
    this.voices = [];
    if (this.synth) {
      const load = () => { this.voices = this.synth.getVoices(); };
      load();
      this.synth.onvoiceschanged = load;
    }
  }

  pickVoice(who) {
    const en = this.voices.filter((v) => /^en/i.test(v.lang));
    if (!en.length) return null;
    const prefMale = ['Daniel', 'George', 'Google UK English Male', 'Male', 'David', 'Alex', 'Fred', 'Arthur', 'Guy'];
    const prefFemale = ['Samantha', 'Female', 'Google UK English Female', 'Karen', 'Moira', 'Zira', 'Victoria'];
    const pref = who === 'mara' || who === 'child' ? prefFemale : prefMale;
    for (const p of pref) { const v = en.find((x) => x.name.includes(p)); if (v) return v; }
    return en[0];
  }

  // channel: 'speaker' (loudspeaker, static), 'near' (in the room), 'radio', 'tape'
  say(text, opts = {}) {
    const item = { text, who: opts.who || 'voss', channel: opts.channel || 'speaker', onEnd: opts.onEnd, delay: opts.delay || 0 };
    if (opts.interrupt) { this.stop(); }
    this.queue.push(item);
    return new Promise((res) => { const prev = item.onEnd; item.onEnd = () => { prev?.(); res(); }; });
  }

  sayLines(lines, opts = {}) {
    let p = Promise.resolve();
    lines.forEach((l, i) => {
      const o = typeof l === 'string' ? { ...opts } : { ...opts, ...l };
      const text = typeof l === 'string' ? l : l.text;
      p = this.say(text, i === 0 ? o : { ...o, interrupt: false });
    });
    return p;
  }

  get busy() { return !!this.current || this.queue.length > 0; }

  stop() {
    this.queue.length = 0;
    if (this.synth) this.synth.cancel();
    if (this.current) { const c = this.current; this.current = null; c.onEnd?.(); }
    this.game.ui?.clearSubtitles();
  }

  update(dt) {
    if (this.current) {
      this.current.t += dt;
      const done = this.current.t >= this.current.minDur && (this.current.spoken || this.current.t >= this.current.maxDur);
      if (done) {
        const c = this.current;
        this.current = null;
        this.game.ui.removeSubtitle(c.subId);
        if (c.channel === 'speaker') this.game.audio.play('static', { dur: 0.25 });
        c.onEnd?.();
      }
      return;
    }
    if (!this.queue.length) return;
    const item = this.queue[0];
    if (item.delay > 0) { item.delay -= dt; return; }
    this.queue.shift();
    this._start(item);
  }

  _start(item) {
    const words = item.text.split(/\s+/).length;
    const est = Math.max(1.6, words * 0.37 + 0.5);
    const s = this.game.settings.data;
    const prof = PROFILES[item.who] || PROFILES.voss;
    item.t = 0;
    item.minDur = est * 0.75;
    item.maxDur = est * 1.6 + 1;
    item.spoken = true;
    item.subId = this.game.ui.addSubtitle(item.text, item.who, prof.label);
    if (item.channel === 'speaker') this.game.audio.play('static', { dur: 0.35 });
    if (item.who !== 'self' && this.synth && s.voiceSynth && s.voice > 0.01 && s.master > 0.01) {
      try {
        const u = new SpeechSynthesisUtterance(item.text);
        u.pitch = prof.pitch; u.rate = prof.rate;
        u.volume = Math.min(1, s.voice * s.master * (item.channel === 'speaker' ? 0.85 : 1));
        const v = this.pickVoice(item.who);
        if (v) u.voice = v;
        item.spoken = false;
        u.onend = () => { item.spoken = true; };
        u.onerror = () => { item.spoken = true; };
        this.synth.speak(u);
      } catch (e) { item.spoken = true; }
    } else {
      item.minDur = est;
    }
    this.current = item;
  }
}
