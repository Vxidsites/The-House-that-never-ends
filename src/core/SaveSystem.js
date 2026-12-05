// localStorage-backed save slots plus a profile that tracks endings & unlocks.
const SLOT_KEY = (s) => `thne_slot_${s}`;
const PROFILE_KEY = 'thne_profile_v1';
export const SLOTS = [1, 2, 3];
export const SAVE_VERSION = 3;

export class SaveSystem {
  constructor(game) {
    this.game = game;
    this.profile = { endings: {}, completed: false, lastSlot: null, runs: 0 };
    try {
      const p = localStorage.getItem(PROFILE_KEY);
      if (p) Object.assign(this.profile, JSON.parse(p));
    } catch (e) { /* ignore */ }
  }

  write(slot, session) {
    const data = { ...session, version: SAVE_VERSION, savedAt: Date.now() };
    try {
      localStorage.setItem(SLOT_KEY(slot), JSON.stringify(data));
      this.profile.lastSlot = slot;
      this.saveProfile();
      return true;
    } catch (e) {
      console.warn('Save failed', e);
      return false;
    }
  }

  read(slot) {
    try {
      const raw = localStorage.getItem(SLOT_KEY(slot));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data.version !== SAVE_VERSION) return null;
      return data;
    } catch (e) { return null; }
  }

  erase(slot) {
    localStorage.removeItem(SLOT_KEY(slot));
    if (this.profile.lastSlot === slot) { this.profile.lastSlot = null; this.saveProfile(); }
  }

  summaries() {
    return SLOTS.map((s) => ({ slot: s, data: this.read(s) }));
  }

  latest() {
    const all = this.summaries().filter((x) => x.data);
    if (!all.length) return null;
    const last = all.find((x) => x.slot === this.profile.lastSlot);
    if (last) return last;
    return all.sort((a, b) => b.data.savedAt - a.data.savedAt)[0];
  }

  recordEnding(letter) {
    this.profile.endings[letter] = (this.profile.endings[letter] || 0) + 1;
    this.profile.completed = true;
    this.profile.runs++;
    this.saveProfile();
  }

  saveProfile() {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(this.profile)); } catch (e) { /* ignore */ }
  }
}
