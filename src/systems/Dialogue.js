import { LINES } from '../story/Lines.js';

// Chooses what the kidnapper says, avoids repeats, rate-limits chatter.
export class Dialogue {
  constructor(game) {
    this.game = game;
    this.cool = 0;
    this.catCool = {};
  }
  get used() { const s = this.game.session; s.usedLines ||= {}; return s.usedLines; }
  get ready() { return this.cool <= 0; }
  has(key) { return !!LINES[key]; }

  say(key, ctx = {}, opts = {}) {
    const lines = LINES[key];
    if (!lines) return null;
    if (!opts.force && (this.cool > 0 || (this.catCool[key] || 0) > 0)) return null;
    if (opts.chance !== undefined && Math.random() > opts.chance) return null;
    const used = this.used[key] || (this.used[key] = []);
    let options = lines.map((l, i) => i).filter((i) => !used.includes(i));
    if (!options.length) { used.length = 0; options = lines.map((l, i) => i); }
    const i = options[(Math.random() * options.length) | 0];
    used.push(i);
    const text = lines[i].replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? '');
    this.cool = opts.force ? 2 : 6;
    this.catCool[key] = 20;
    return this.game.voice.say(text, { who: 'voss', channel: opts.channel || 'speaker', delay: opts.delay || 0 });
  }

  // Play a whole scripted sequence (cinematic beats).
  sequence(key, opts = {}) {
    const lines = LINES[key] || [];
    this.cool = 4;
    return this.game.voice.sayLines(lines.map((t) => ({ text: t, who: 'voss', channel: opts.channel || 'speaker' })));
  }

  update(dt) {
    this.cool -= dt;
    for (const k in this.catCool) this.catCool[k] -= dt;
  }
}
