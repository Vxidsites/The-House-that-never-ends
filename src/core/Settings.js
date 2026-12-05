// Persistent player settings.
const KEY = 'thne_settings_v1';

export const DEFAULT_SETTINGS = {
  quality: 'medium',      // low | medium | high
  resScale: 1,            // 0.5 .. 1 internal render resolution
  sensitivity: 1,
  invertY: false,
  fov: 72,
  brightness: 1,
  headBob: true,
  master: 0.85,
  music: 0.6,
  sfx: 0.85,
  voice: 0.9,
  subtitles: true,
  voiceSynth: true,
  crouchToggle: false,
};

export class Settings {
  constructor() {
    this.data = { ...DEFAULT_SETTINGS };
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) Object.assign(this.data, JSON.parse(raw));
    } catch (e) { /* storage unavailable */ }
    this.listeners = new Set();
  }
  set(key, value) {
    this.data[key] = value;
    this.save();
    for (const fn of this.listeners) fn(key, value);
  }
  reset() {
    this.data = { ...DEFAULT_SETTINGS };
    this.save();
    for (const fn of this.listeners) fn('*', null);
  }
  onChange(fn) { this.listeners.add(fn); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ } }
}
