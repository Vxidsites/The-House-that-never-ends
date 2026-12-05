import { EventBus } from './EventBus.js';
import { Settings } from './Settings.js';
import { Engine } from './Engine.js';
import { Input } from './Input.js';
import { SaveSystem } from './SaveSystem.js';
import { AudioEngine } from '../audio/AudioEngine.js';
import { Voice } from '../audio/Voice.js';
import { UI, CHAPTERS } from '../ui/UI.js';
import { Player } from '../player/Player.js';
import { Inventory } from '../systems/Inventory.js';
import { Interaction } from '../systems/Interaction.js';
import { Surveillance } from '../systems/Surveillance.js';
import { Director } from '../systems/Director.js';
import { Dialogue } from '../systems/Dialogue.js';
import { Kidnapper } from '../ai/Kidnapper.js';
import { LevelManager } from '../levels/LevelManager.js';
import { Endings } from '../ui/Endings.js';
import { DOCS, EVIDENCE_IDS } from '../story/Documents.js';
import { createEntity } from '../world/Entities.js';
import { KnifeScene } from '../systems/KnifeScene.js';
import { MenuScene } from '../ui/MenuScene.js';
import { clamp, deepClone } from './util.js';

export const DIFFICULTY = {
  easy: { label: 'Lenient', vision: 0.8, hearing: 0.75, speed: 0.9, chase: 3.3, learn: 0.5, learnCap: 0.15, captures: 6, noise: 0.85, battery: 0.75, cams: 0.7 },
  normal: { label: 'Watched', vision: 1, hearing: 1, speed: 1, chase: 3.7, learn: 1, learnCap: 0.3, captures: 4, noise: 1, battery: 1, cams: 1 },
  hard: { label: 'Studied', vision: 1.2, hearing: 1.25, speed: 1.1, chase: 4.05, learn: 1.6, learnCap: 0.45, captures: 2, noise: 1.15, battery: 1.25, cams: 1.3 },
};

// Starting kit when a chapter is launched from the chapter select.
const CHAPTER_KIT = {
  1: [],
  2: [['screwdriver', 1], ['flashlight', 1], ['battery', 1]],
  3: [['screwdriver', 1], ['flashlight', 1], ['battery', 2]],
  4: [['screwdriver', 1], ['flashlight', 1], ['battery', 2], ['card_maint', 1]],
  5: [['screwdriver', 1], ['flashlight', 1], ['battery', 2], ['card_maint', 1], ['card_director', 1]],
};

export class Game {
  constructor() {
    this.mode = 'boot';
    this.bus = new EventBus();
    this.settings = new Settings();
    this.engine = new Engine(this);
    this.input = new Input(this);
    this.save = new SaveSystem(this);
    this.audio = new AudioEngine(this);
    this.voice = new Voice(this);
    this.ui = new UI(this);
    this.session = this.blankSession(1, 'normal');
    this.inventory = new Inventory(this);
    this.player = new Player(this);
    this.interaction = new Interaction(this);
    this.surveillance = new Surveillance(this);
    this.director = new Director(this);
    this.dialogue = new Dialogue(this);
    this.ai = new Kidnapper(this);
    this.levels = new LevelManager(this);
    this.endings = new Endings(this);
    this.knife = new KnifeScene(this);
    this.menuScene = new MenuScene(this);
    this.level = null;
    this.debug = new URLSearchParams(location.search).has('debug');
    this.ui.screen('boot');
    this.last = performance.now();
    this.tick = this.tick.bind(this);
    requestAnimationFrame(this.tick);
    addEventListener('beforeunload', (e) => {
      if (this.mode !== 'menu' && this.mode !== 'boot' && this.mode !== 'exit' && !this.debug) { e.preventDefault(); e.returnValue = ''; }
    });
    if (this.debug) window.game = this;
  }

  get state() { return this.mode; }
  get difficulty() { return DIFFICULTY[this.session.difficulty] || DIFFICULTY.normal; }

  blankSession(slot, diff) {
    return {
      slot, difficulty: diff, difficultyLabel: DIFFICULTY[diff]?.label, chapter: 1, levelId: 'house',
      flags: {}, levelState: {}, inventory: [], battery: 100, docs: [], evidence: [], decisions: {},
      captures: 0, memory: {}, playtime: 0, objective: '', checkpoint: null, usedLines: {},
    };
  }

  boot() {
    this.audio.init();
    this.ui.screen('menu');
    this.mode = 'menu';
    this.menuScene.start();
    this.audio.setAmbience('house');
    if (this.debug && new URLSearchParams(location.search).get('autostart')) {
      const p = new URLSearchParams(location.search);
      this.startChapter(parseInt(p.get('autostart'), 10), 3, p.get('diff') || 'normal');
    }
  }

  // ---------------- run management ----------------
  async newGame(slot, diff) {
    this.session = this.blankSession(slot, diff);
    await this.levels.load('house', 'start', true);
  }

  async startChapter(n, slot, diff = 'normal') {
    this.session = this.blankSession(slot, diff);
    this.session.chapter = n;
    for (const [id, c] of CHAPTER_KIT[n]) this.inventory.add(id, c, true);
    if (n >= 4) this.session.flags.maze_done = true;
    await this.levels.load(CHAPTERS[n - 1].level, 'start', true);
  }

  continueGame() {
    const l = this.save.latest();
    if (l) this.loadSlot(l.slot);
  }

  async loadSlot(slot, keep) {
    const data = this.save.read(slot);
    if (!data) { this.ui.toast('That save could not be read.'); return; }
    const s = deepClone(data);
    if (keep) Object.assign(s, keep);
    this.session = s;
    const cp = s.checkpoint;
    await this.levels.load(cp.levelId, cp, false);
  }

  checkpoint(id, spawn, silent) {
    const s = this.session;
    s.levelId = this.level.id;
    s.checkpoint = { id, levelId: this.level.id, x: spawn.x, z: spawn.z, yaw: spawn.yaw ?? this.player.yaw };
    const ok = this.save.write(s.slot, deepClone(s));
    if (ok && !silent) this.ui.checkpointFlash();
  }

  async restartCheckpoint() {
    await this.loadSlot(this.session.slot, { memory: this.session.memory, captures: this.session.captures, usedLines: this.session.usedLines });
  }

  async onCaptured() {
    if (this.mode === 'cinematic' || this.mode === 'ending') return;
    this.surveillance.closeFeeds(true);
    this.ui.closePanels(true);
    this.setMode('cinematic');
    this.ui.showHUD(false);
    this.player.locked = true;
    if (this.player.hidden) this.player.exitHide();
    this.player.flashOn = false; this.ui.setFlash(false);
    this.audio.setChase(false);
    this.voice.stop();
    this.session.captures++;
    const limit = this.difficulty.captures;
    await this.knife.start();
    await this.ui.fade(true, 600);
    this.player.locked = false;
    this.voice.stop();
    if (this.session.captures >= limit) {
      this.endings.play('E');
      return;
    }
    await this.restartCheckpoint();
    const left = limit - this.session.captures;
    this.ui.toast(left === 1 ? 'He won\'t let you go again.' : `${left} chances left.`, 'evidence');
  }

  async quitToMenu(fromEnding) {
    if (!fromEnding && this.session.checkpoint && this.level) {
      // persist learning & progress counters into the current checkpoint save
      const data = this.save.read(this.session.slot);
      if (data) { data.memory = this.session.memory; data.playtime = this.session.playtime; data.captures = this.session.captures; this.save.write(this.session.slot, data); }
    }
    this.voice.stop();
    this.surveillance.closeFeeds(true);
    this.ui.closePanels(true);
    this.levels.unload();
    this.endings.stop();
    this.audio.stopAll();
    this.audio.setAmbience('house');
    this.ui.showHUD(false);
    this.ui.fade(false, 10);
    this.input.unlock();
    this.mode = 'menu';
    this.ui.screen('menu');
    this.menuScene.start();
  }

  exit() {
    this.mode = 'exit';
    this.audio.setAmbience(null);
    this.ui.screen('exit-screen');
    try { window.close(); } catch (e) { /* browsers may refuse */ }
  }

  // ---------------- flags / story ----------------
  flag(k) { return !!this.session.flags[k]; }
  setFlag(k, v = true) { this.session.flags[k] = v; this.bus.emit('flag', k); this.level?.def.script?.onFlag?.(this.level, this, k); }

  setObjective(text) {
    this.session.objective = text;
    this.ui.setObjective(text);
  }

  readDoc(id, silent) {
    const d = DOCS[id];
    if (!d) return;
    const s = this.session;
    const isNew = !s.docs.includes(id);
    if (isNew) {
      s.docs.push(id);
      if (d.evidence) {
        s.evidence.push(id);
        this.ui.toast(`Evidence ${s.evidence.length} / 5`, 'evidence');
        this.audio.play('stinger', { vol: 0.5 });
      } else this.ui.toast('New document');
      this.director.record('secret', id);
    }
    if (!silent) this.ui.openReader(id);
  }

  playTape(id) {
    const d = DOCS[id];
    this.readDoc(id, true);
    this.voice.sayLines(d.lines.map((l) => ({ ...l, channel: 'tape' })));
  }

  async teleport(cell, yaw = 0, fade) {
    const L = this.level;
    if (fade) { this.player.locked = true; await this.ui.fade(true, 400); }
    const c = L.center(cell[0], cell[1]);
    this.player.spawn(c.x, c.z, yaw);
    this.audio.play('step_wood', { vol: 0.6 });
    this.emitNoise(c.x, c.z, 4, 'stairs');
    if (fade) { await this.ui.fade(false, 400); this.player.locked = false; }
  }

  placeTrap(cx, cz) {
    const L = this.level;
    const t = createEntity(L, { t: 'trap', at: [cx, cz], rot2: Math.random() * Math.PI });
    if (t) L.addEntity(t);
  }

  emitNoise(x, z, radius, type, loud) {
    if (radius > 9) this.director.record('noise');
    this.ai.hear({ x, z, radius, type, loud });
    this.bus.emit('noise', { x, z, radius, type });
  }

  // ---------------- modes & input ----------------
  setMode(m) {
    const prev = this.mode;
    this.mode = m;
    if (m === 'playing') {
      this.ui.showHUD(true);
      this.ui.screen(null);
      if (!this.input.locked) this.input.lock();
    } else if (m === 'panel') {
      this.ui.setPrompt(null);
      this.input.unlock();
    } else if (m === 'paused') {
      this.ui.setPauseStats();
      this.ui.screen('pause');
      this.input.unlock();
    }
    void prev;
  }

  pause() {
    if (this.mode !== 'playing' && this.mode !== 'feed') return;
    if (this.mode === 'feed') this.surveillance.closeFeeds(true);
    this.voice.synth?.pause?.();
    this.setMode('paused');
  }

  resume() {
    this.voice.synth?.resume?.();
    this.ui.closePanels(true);
    this.setMode('playing');
  }

  onPointerUnlock() {
    if (this.input.expectUnlock) { this.input.expectUnlock = false; return; }
    if (this.mode === 'playing' || this.mode === 'feed') this.pause();
  }
  onPointerLock() { if (this.ui.current === 'resume-click') this.ui.screen(null); }
  onPointerLockError() { if (this.mode === 'playing') this.ui.screen('resume-click'); }

  onKeyDown(e) {
    const m = this.mode, ui = this.ui;
    if (m === 'panel') {
      if (ui.panel === 'keypad' && (/^Digit|^Numpad/.test(e.code) || e.code === 'Backspace' || e.code === 'Enter')) {
        ui.keypadKey(e.code === 'Backspace' ? 'Backspace' : e.code === 'Enter' ? 'Enter' : e.key);
        return;
      }
      if (e.code === 'Escape') { if (ui.panel === 'journal' && ui.journalFromPause) { ui.closePanels(true); this.setMode('paused'); } else ui.closePanels(); return; }
      if ((e.code === 'Tab' || e.code === 'KeyI') && ui.panel === 'inventory') { ui.closePanels(); return; }
      if (e.code === 'KeyJ' && ui.panel === 'journal') { if (ui.journalFromPause) { ui.closePanels(true); this.setMode('paused'); } else ui.closePanels(); return; }
      if (e.code === 'KeyJ' && ui.panel === 'inventory') { ui.openJournal(); return; }
      if ((e.code === 'KeyE' || e.code === 'Space') && ui.panel === 'reader') { ui.closePanels(); return; }
      return;
    }
    if (m === 'paused' && e.code === 'Escape') { if (ui.current === 'settings') ui.screen('pause'); else this.resume(); return; }
    if (m !== 'playing') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { this.pause(); return; }
    if (e.code === 'Tab' || e.code === 'KeyI') { ui.openInventory(); return; }
    if (e.code === 'KeyJ') { ui.openJournal(); return; }
    if (e.code === 'KeyF') { this.player.toggleFlashlight(); return; }
  }

  // ---------------- main loop ----------------
  tick(now) {
    requestAnimationFrame(this.tick);
    let dt = (now - this.last) / 1000;
    this.last = now;
    dt = clamp(dt, 0, 0.05);
    const m = this.mode;
    if (this.level && (m === 'playing' || m === 'feed' || m === 'cinematic' || (m === 'panel' && ['keypad', 'circuit', 'breaker'].includes(this.ui.panel)))) {
      this.session.playtime += dt;
      if (this.knife.active) this.knife.update(dt);
      else if (m === 'playing') this.player.update(dt);
      else { this.player.applyCamera(dt); this.player.updateFlash(dt); if (m === 'cinematic' && this.player.lookTarget) this.player.update(0.0001); }
      if (m === 'playing') this.interaction.update();
      this.level.update(dt);
      this.ai.update(dt);
      this.surveillance.update(dt);
      if (m !== 'cinematic') this.director.update(dt);
      this.updateTension(dt);
    }
    if (this.endings.active) this.endings.update(dt);
    this.dialogue.update(dt);
    if (m !== 'paused') this.voice.update(dt);
    if (this.audio.ready) {
      this.audio.updateListener(this.engine.camera);
      if (this.level) this.audio.updateAmbience(dt, this.player.pos);
    }
    if (this.menuScene.active) this.menuScene.update(dt);
    if (this.level || this.endings.active || this.menuScene.active) this.engine.render();
    this.input.endFrame();
  }

  updateTension(dt) {
    let t = this.level.def.tension ?? 0.15;
    const ai = this.ai;
    if (ai.active) {
      const d = Math.hypot(ai.pos.x - this.player.pos.x, ai.pos.z - this.player.pos.z);
      t = Math.max(t, clamp(1 - d / 22, 0, 1) * 0.7 + ai.awareness * 0.3);
      if (this.player.hidden && d < 7) {
        this.hbT = (this.hbT || 0) - dt;
        if (this.hbT <= 0) { this.hbT = 0.55 + d * 0.08; this.audio.play('heartbeat', { vol: clamp(1.2 - d / 7, 0.2, 1) }); }
      }
    }
    this.audio.setTension(t);
  }
}

export { EVIDENCE_IDS };
