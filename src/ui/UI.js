import * as THREE from 'three';
import { ITEMS } from '../story/Items.js';
import { DOCS, EVIDENCE_IDS } from '../story/Documents.js';
import { buildItemModel } from '../world/Props.js';
import { formatTime } from '../core/util.js';
import { SLOTS } from '../core/SaveSystem.js';

const $ = (id) => document.getElementById(id);
const show = (el, on = true) => { (typeof el === 'string' ? $(el) : el).classList.toggle('hidden', !on); };

const CHAPTERS = [
  { n: 1, title: 'The House', level: 'house' },
  { n: 2, title: 'The Revelation', level: 'courtyard' },
  { n: 3, title: 'The Maze', level: 'maze' },
  { n: 4, title: 'The Underground Facility', level: 'facility' },
  { n: 5, title: 'The Final Escape', level: 'core' },
];
export { CHAPTERS };

export class UI {
  constructor(game) {
    this.game = game;
    this.subs = new Map();
    this.subId = 0;
    this.panel = null;
    this.setupGrain();
    this.bindMenus();
    this.buildSettings();
  }

  // ---------------- screens ----------------
  screen(name) {
    for (const id of ['boot', 'menu', 'newgame', 'loadmenu', 'chapters', 'settings', 'credits', 'pause', 'loading', 'ending', 'exit-screen', 'resume-click']) show(id, id === name);
    this.current = name;
    if (name === 'menu') this.refreshMenu();
  }

  bindMenus() {
    const g = this.game;
    $('boot').addEventListener('click', () => g.boot());
    document.querySelectorAll('[data-act]').forEach((el) => el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      g.audio.play('beep', { vol: 0.25 });
      this.onAct(el.dataset.act, el);
    }));
    $('diff-pick').querySelectorAll('span').forEach((s) => s.addEventListener('click', () => {
      $('diff-pick').querySelectorAll('span').forEach((x) => x.classList.remove('active'));
      s.classList.add('active');
      this.pickDiff = s.dataset.v;
    }));
    this.pickDiff = 'normal';
    $('resume-click').addEventListener('click', () => g.input.lock());
    document.querySelectorAll('#journal .tabs span').forEach((t) => t.addEventListener('click', () => this.journalTab(t.dataset.tab)));
    $('reader').addEventListener('click', () => this.closeReader());
    // keypad buttons
    const kk = $('keypad-keys');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'].forEach((k) => {
      const s = document.createElement('span'); s.textContent = k;
      s.addEventListener('click', () => this.keypadKey(k === 'C' ? 'Backspace' : k === '⏎' ? 'Enter' : k));
      kk.appendChild(s);
    });
  }

  onAct(act) {
    const g = this.game;
    switch (act) {
      case 'continue': g.continueGame(); break;
      case 'new': this.openNewGame(); break;
      case 'load': this.openLoad(); break;
      case 'chapters': this.openChapters(); break;
      case 'settings': this.settingsFrom = this.current; this.screen('settings'); break;
      case 'credits': this.screen('credits'); break;
      case 'exit': g.exit(); break;
      case 'back': this.screen(this.current === 'settings' && this.settingsFrom === 'pause' ? 'pause' : 'menu'); break;
      case 'defaults': g.settings.reset(); this.buildSettings(); break;
      case 'begin': g.newGame(this.pickSlot || 1, this.pickDiff); break;
      case 'resume': g.resume(); break;
      case 'journal': this.screen(null); g.mode = 'paused'; this.openJournal(true); break;
      case 'checkpoint': g.restartCheckpoint(); break;
      case 'quit': g.quitToMenu(); break;
      case 'menu': g.quitToMenu(true); break;
      default: break;
    }
  }

  refreshMenu() {
    const latest = this.game.save.latest();
    $('btn-continue').classList.toggle('disabled', !latest);
    $('btn-chapters').classList.toggle('hidden', !this.game.save.profile.completed);
    const p = this.game.save.profile;
    const seen = Object.keys(p.endings || {}).sort().join(' ');
    $('menu-foot').textContent = seen ? `Endings witnessed: ${seen}   ·   ${Object.keys(p.endings).length}/5` : 'v1.0 · best with headphones';
  }

  slotCard(slot, data, onClick, withDelete) {
    const d = document.createElement('div');
    d.className = 'slotcard' + (data ? '' : ' empty');
    if (data) {
      const ch = CHAPTERS.find((c) => c.n === data.chapter);
      d.innerHTML = `${withDelete ? '<span class="del">erase</span>' : ''}<b>Slot ${slot} — Chapter ${data.chapter}: ${ch?.title || ''}</b>${data.difficultyLabel || data.difficulty} · ${formatTime(data.playtime || 0)} · evidence ${data.evidence?.length || 0}/5<br><span style="color:#777">${new Date(data.savedAt).toLocaleString()}</span>`;
    } else d.innerHTML = `<b>Slot ${slot}</b>Empty`;
    d.addEventListener('click', (ev) => {
      if (ev.target.classList.contains('del')) {
        ev.stopPropagation();
        if (confirm(`Erase slot ${slot}? This can't be undone.`)) { this.game.save.erase(slot); this.openLoad(); }
        return;
      }
      onClick();
    });
    return d;
  }

  openNewGame() {
    const box = $('slot-pick');
    box.innerHTML = '';
    const sums = this.game.save.summaries();
    this.pickSlot = (sums.find((s) => !s.data) || sums[0]).slot;
    const render = () => {
      box.innerHTML = '';
      for (const s of sums) {
        const c = this.slotCard(s.slot, s.data, () => { this.pickSlot = s.slot; render(); });
        if (s.slot === this.pickSlot) c.classList.add('active');
        if (s.data) c.title = 'Starting here overwrites this save';
        box.appendChild(c);
      }
    };
    render();
    this.screen('newgame');
  }

  openLoad() {
    const box = $('load-slots');
    box.innerHTML = '';
    for (const s of this.game.save.summaries()) {
      box.appendChild(this.slotCard(s.slot, s.data, () => { if (s.data) this.game.loadSlot(s.slot); }, !!s.data));
    }
    this.screen('loadmenu');
  }

  openChapters() {
    const box = $('chapter-list');
    box.innerHTML = '';
    for (const c of CHAPTERS) {
      const d = document.createElement('div');
      d.className = 'slotcard';
      d.innerHTML = `<b>Chapter ${c.n} — ${c.title}</b>Starts a fresh run from this chapter in slot 3 (${this.pickDiff} difficulty).`;
      d.addEventListener('click', () => this.game.startChapter(c.n, 3, this.pickDiff));
      box.appendChild(d);
    }
    this.screen('chapters');
  }

  // ---------------- settings ----------------
  buildSettings() {
    const g = this.game, s = g.settings;
    const grid = $('settings-grid');
    grid.innerHTML = '';
    const sect = (t) => { const d = document.createElement('div'); d.className = 'sect'; d.textContent = t; grid.appendChild(d); };
    const row = (label, input, val) => {
      const l = document.createElement('label'); l.textContent = label;
      const v = document.createElement('span'); v.className = 'val'; v.textContent = val ?? '';
      grid.append(l, input, v);
      return v;
    };
    const range = (key, label, min, max, step, fmt = (x) => x) => {
      const i = document.createElement('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = s.data[key];
      const v = row(label, i, fmt(s.data[key]));
      i.addEventListener('input', () => { s.set(key, parseFloat(i.value)); v.textContent = fmt(parseFloat(i.value)); });
    };
    const check = (key, label) => {
      const i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!s.data[key];
      row(label, i);
      i.addEventListener('change', () => s.set(key, i.checked));
    };
    const select = (key, label, opts) => {
      const i = document.createElement('select');
      for (const [v, t] of opts) { const o = document.createElement('option'); o.value = v; o.textContent = t; i.appendChild(o); }
      i.value = s.data[key];
      row(label, i);
      i.addEventListener('change', () => s.set(key, i.value));
    };
    const pct = (x) => Math.round(x * 100) + '%';
    sect('Graphics');
    select('quality', 'Quality', [['low', 'Low — no shadows'], ['medium', 'Medium'], ['high', 'High — sharp shadows']]);
    range('resScale', 'Render resolution', 0.5, 1, 0.05, pct);
    range('brightness', 'Brightness', 0.6, 1.8, 0.05, pct);
    range('fov', 'Field of view', 55, 100, 1, (x) => x + '°');
    check('headBob', 'Head bob');
    sect('Controls');
    range('sensitivity', 'Mouse sensitivity', 0.2, 3, 0.05, (x) => x.toFixed(2));
    check('invertY', 'Invert mouse Y');
    check('crouchToggle', 'C toggles crouch (instead of hold)');
    sect('Audio');
    range('master', 'Master volume', 0, 1, 0.01, pct);
    range('music', 'Music volume', 0, 1, 0.01, pct);
    range('sfx', 'Sound effects volume', 0, 1, 0.01, pct);
    range('voice', 'Voice volume', 0, 1, 0.01, pct);
    check('voiceSynth', 'Spoken voice (speech synthesis)');
    check('subtitles', 'Subtitles');
    const note = document.createElement('div'); note.className = 'sect'; note.style.color = '#777'; note.style.letterSpacing = '.1em'; note.style.textTransform = 'none';
    note.textContent = 'Crouch: hold C (or Ctrl). Ctrl+W closes browser tabs, so C is safer. Antialiasing changes apply on reload.';
    grid.appendChild(note);
  }

  // ---------------- HUD ----------------
  showHUD(on) { show('hud', on); }

  setObjective(text) {
    $('objective-text').textContent = text || '';
    $('objective').classList.remove('flash'); void $('objective').offsetWidth; $('objective').classList.add('flash');
    $('objective').style.opacity = text ? 0.85 : 0;
  }

  setPrompt(text) {
    if (text === this._prompt) return;
    this._prompt = text;
    show('prompt', !!text);
    $('crosshair').classList.toggle('active', !!text);
    if (text) $('prompt-text').textContent = text;
  }

  toast(text, cls = '') {
    const d = document.createElement('div');
    d.className = 'toast ' + cls; d.textContent = text;
    $('toasts').appendChild(d);
    setTimeout(() => d.remove(), 4300);
  }

  hint(html, secs = 6) {
    const h = $('hint'); h.innerHTML = html; show(h, true);
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => show(h, false), secs * 1000);
  }

  thought(text) {
    const id = this.addSubtitle(text, 'self', '');
    setTimeout(() => this.removeSubtitle(id), Math.max(2500, text.length * 60));
  }

  addSubtitle(text, who, label) {
    const id = ++this.subId;
    if (!this.game.settings.data.subtitles && who !== 'self') return id;
    const d = document.createElement('div');
    d.className = 'line ' + who;
    d.innerHTML = (label ? `<span class="who">${label}</span>` : '') + text;
    const wrap = document.createElement('div'); wrap.appendChild(d);
    $('subtitles').appendChild(wrap);
    this.subs.set(id, wrap);
    while ($('subtitles').children.length > 3) { $('subtitles').firstChild.remove(); }
    return id;
  }
  removeSubtitle(id) { const el = this.subs.get(id); if (el) { el.remove(); this.subs.delete(id); } }
  clearSubtitles() { $('subtitles').innerHTML = ''; this.subs.clear(); }

  setFlash(on) { $('flash-icon').classList.toggle('on', on); }
  setBattery(v, has) {
    $('power').style.visibility = has ? 'visible' : 'hidden';
    const f = $('battery-fill');
    const w = Math.round(v) + '%';
    if (f.style.width !== w) f.style.width = w;
    f.classList.toggle('low', v < 15);
  }
  setStamina(v, showIt) {
    $('stamina-fill').style.width = (v * 100).toFixed(0) + '%';
    $('stamina').style.opacity = showIt && v < 0.98 ? 1 : 0;
  }
  setAwareness(v, alert) {
    const e = $('eye');
    e.style.opacity = v < 0.05 ? 0 : 0.3 + v * 0.7;
    e.classList.toggle('alert', alert || v >= 1);
  }
  checkpointFlash() { const c = $('checkpoint'); show(c, false); void c.offsetWidth; show(c, true); clearTimeout(this._cpT); this._cpT = setTimeout(() => show(c, false), 3200); }
  chapterCard(n, title) {
    const c = $('chapter-card');
    c.querySelector('.num').textContent = 'Chapter ' + ['One', 'Two', 'Three', 'Four', 'Five'][n - 1];
    c.querySelector('.title').textContent = title;
    show(c, false); void c.offsetWidth; show(c, true);
    clearTimeout(this._ccT); this._ccT = setTimeout(() => show(c, false), 6000);
  }
  flashDamage() { const d = $('damage'); d.style.opacity = 1; setTimeout(() => { d.style.opacity = 0; }, 350); }
  setHideOverlay(kind) {
    const o = $('hide-overlay');
    o.className = kind ? kind : 'hidden';
  }
  showFeed(on) { show('feed-overlay', on); document.body.classList.toggle('feed', on); }
  setFeedInfo(name, off) {
    $('feed-name').textContent = off ? name + ' — NO SIGNAL' : name;
    const d = new Date(); $('feed-time').textContent = d.toTimeString().slice(0, 8);
    $('view').style.opacity = off ? 0.08 : 1;
  }
  fade(on, ms = 600) {
    const f = $('fade'); f.style.transitionDuration = ms + 'ms'; f.classList.toggle('on', on);
    return new Promise((r) => setTimeout(r, ms));
  }
  loading(text) { $('loading-text').textContent = text; this.screen('loading'); }

  setupGrain() {
    const c = $('grain'); c.width = 192; c.height = 108;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(c.width, c.height);
    setInterval(() => {
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      ctx.putImageData(img, 0, 0);
    }, 60);
  }

  // ---------------- panels ----------------
  openPanel(id) {
    this.closePanels(true);
    this.panel = id;
    show(id, true);
    this.game.setMode('panel');
  }
  closePanels(silent) {
    for (const id of ['inventory', 'journal', 'reader', 'keypad', 'circuit', 'breaker', 'choice']) show(id, false);
    const was = this.panel;
    this.panel = null;
    if (this.inspect) this.inspect.active = false;
    if (!silent && was) this.game.resume();
  }

  // inventory with live 3D inspection
  openInventory() {
    this.openPanel('inventory');
    this.renderInventory();
  }
  renderInventory() {
    const grid = $('inv-grid');
    grid.innerHTML = '';
    const list = this.game.inventory.list;
    for (let i = 0; i < 16; i++) {
      const it = list[i];
      const d = document.createElement('div');
      d.className = 'slot' + (it ? '' : ' empty');
      if (it) {
        const def = ITEMS[it.id];
        d.innerHTML = `${def.icon}<span class="n">${def.name}</span>${it.n > 1 ? `<span class="c">×${it.n}</span>` : ''}`;
        d.addEventListener('click', () => this.selectItem(it.id, d));
        if (this.selItem === it.id) d.classList.add('sel');
      }
      grid.appendChild(d);
    }
    if (this.selItem && this.game.inventory.has(this.selItem)) this.selectItem(this.selItem);
    else if (list[0]) this.selectItem(list[0].id);
    else { $('inv-name').textContent = 'Empty pockets'; $('inv-desc').textContent = 'Nothing yet.'; $('inv-actions').innerHTML = ''; }
  }
  selectItem(id, el) {
    this.selItem = id;
    document.querySelectorAll('#inv-grid .slot').forEach((s) => s.classList.remove('sel'));
    if (el) el.classList.add('sel');
    const def = ITEMS[id];
    $('inv-name').textContent = def.name;
    $('inv-desc').textContent = def.desc;
    const acts = $('inv-actions'); acts.innerHTML = '';
    if (def.usable || id === 'flashlight') {
      const a = document.createElement('a'); a.textContent = id === 'flashlight' ? 'Toggle' : 'Use';
      a.addEventListener('click', () => { if (this.game.inventory.use(id)) this.renderInventory(); });
      acts.appendChild(a);
    }
    this.showInspect(def);
  }
  showInspect(def) {
    if (!this.inspect) {
      const canvas = $('inspect-canvas');
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      r.setPixelRatio(Math.min(2, devicePixelRatio));
      r.outputColorSpace = THREE.SRGBColorSpace;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(35, 320 / 240, 0.01, 10);
      cam.position.set(0, 0.12, 0.6); cam.lookAt(0, 0, 0);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x302820, 1.4));
      const kl = new THREE.DirectionalLight(0xfff0d8, 2.5); kl.position.set(1, 2, 2); scene.add(kl);
      const holder = new THREE.Group(); scene.add(holder);
      this.inspect = { r, scene, cam, holder, rx: 0.4, ry: 0, drag: false, active: false };
      let lx = 0, ly = 0;
      canvas.addEventListener('mousedown', (e) => { this.inspect.drag = true; lx = e.clientX; ly = e.clientY; });
      addEventListener('mouseup', () => { if (this.inspect) this.inspect.drag = false; });
      addEventListener('mousemove', (e) => { const I = this.inspect; if (!I?.drag) return; I.ry += (e.clientX - lx) * 0.01; I.rx += (e.clientY - ly) * 0.01; lx = e.clientX; ly = e.clientY; });
      const loop = () => {
        const I = this.inspect;
        if (I.active) {
          if (!I.drag) I.ry += 0.01;
          I.holder.rotation.set(I.rx, I.ry, 0);
          I.r.render(I.scene, I.cam);
        }
        requestAnimationFrame(loop);
      };
      loop();
    }
    const I = this.inspect;
    I.holder.clear();
    const m = buildItemModel(def.model, def.color);
    const bb = new THREE.Box3().setFromObject(m);
    const size = bb.getSize(new THREE.Vector3()).length();
    m.scale.setScalar(0.32 / Math.max(size, 0.01));
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    m.position.sub(c);
    I.holder.add(m);
    I.active = true;
  }

  // journal
  openJournal(fromPause) {
    this.journalFromPause = fromPause;
    this.openPanel('journal');
    this.journalTab(this._jtab || 'docs');
  }
  journalTab(tab) {
    this._jtab = tab;
    document.querySelectorAll('#journal .tabs span').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    const list = $('journal-list'); list.innerHTML = '';
    const view = $('journal-view'); view.innerHTML = '';
    const s = this.game.session;
    if (tab === 'notes') {
      list.innerHTML = '';
      const knows = s.docs.map((d) => DOCS[d]?.know).filter(Boolean);
      view.innerHTML = `<h3>What I know</h3>` + (knows.length ? '<ul>' + knows.map((k) => `<li style="margin-bottom:10px">${k}</li>`).join('') + '</ul>' : '<p>Nothing yet. I need to look around.</p>') +
        `<h3 style="margin-top:28px">Right now</h3><p>${s.objective || '—'}</p>`;
      return;
    }
    const ids = tab === 'docs' ? s.docs.filter((d) => !DOCS[d]?.evidence) : EVIDENCE_IDS;
    if (!ids.length) view.innerHTML = '<p style="color:#777">Nothing collected yet.</p>';
    ids.forEach((id, i) => {
      const li = document.createElement('li');
      const have = s.docs.includes(id);
      if (tab === 'evidence' && !have) { li.textContent = `${i + 1}. — missing —`; li.className = 'locked'; }
      else {
        li.textContent = (tab === 'evidence' ? `${i + 1}. ` : '') + DOCS[id].title;
        li.addEventListener('click', () => {
          list.querySelectorAll('li').forEach((x) => x.classList.remove('sel'));
          li.classList.add('sel');
          view.innerHTML = `<h3>${DOCS[id].title}</h3>${DOCS[id].body}`;
        });
      }
      list.appendChild(li);
    });
    if (tab === 'evidence') view.innerHTML = `<h3>Evidence ${s.evidence.length} / 5</h3><p style="color:#9a9384">Some things in this place were never meant to be found. If I find all of it, maybe someone outside could hear.</p>`;
  }

  // reader
  openReader(docId) {
    const d = DOCS[docId];
    if (!d) return;
    this.openPanel('reader');
    const paper = document.querySelector('#reader .paper');
    paper.className = 'paper ' + (d.style || 'paper');
    $('reader-title').textContent = d.title;
    $('reader-body').innerHTML = d.body;
  }
  closeReader() { if (this.panel === 'reader') this.closePanels(); }

  // keypad
  openKeypad(title, len, onSubmit) {
    this.openPanel('keypad');
    $('keypad-title').textContent = title;
    this.kp = { len, val: '', onSubmit };
    this.updKeypad();
  }
  updKeypad(err) {
    const d = $('keypad-display');
    d.textContent = (this.kp.val + '_'.repeat(this.kp.len)).slice(0, this.kp.len);
    d.classList.toggle('err', !!err);
  }
  keypadKey(k) {
    if (!this.kp) return;
    const g = this.game;
    if (/^\d$/.test(k) && this.kp.val.length < this.kp.len) { this.kp.val += k; g.audio.play('beep'); this.updKeypad(); }
    else if (k === 'Backspace') { this.kp.val = this.kp.val.slice(0, -1); g.audio.play('beep', { vol: 0.5 }); this.updKeypad(); }
    if (this.kp.val.length === this.kp.len || k === 'Enter') {
      const ok = this.kp.onSubmit(this.kp.val);
      if (ok) { this.kp = null; setTimeout(() => this.closePanels(), 350); $('keypad-display').textContent = 'OPEN'; }
      else { this.updKeypad(true); this.kp.val = ''; setTimeout(() => this.kp && this.updKeypad(), 600); }
    }
  }

  // circuit puzzle: tiles = [{type, rot, fixed}], ports bitmask N1 E2 S4 W8
  openCircuit(def, onSolved) {
    this.openPanel('circuit');
    const BASE = { straight: 5, corner: 3, tee: 7, cross: 15, source: 4, relay: 1, empty: 0 };
    const rotm = (m, r) => { for (let i = 0; i < r; i++) m = ((m << 1) | (m >> 3)) & 15; return m; };
    const N = def.size;
    const tiles = def.tiles;
    const grid = $('circuit-grid');
    grid.style.gridTemplateColumns = `repeat(${N}, 70px)`;
    const svgFor = (t, powered) => {
      const col = powered ? '#e8b65a' : '#555';
      const m = BASE[t.type];
      let p = '';
      if (m & 1) p += `<line x1="50" y1="50" x2="50" y2="0"/>`;
      if (m & 2) p += `<line x1="50" y1="50" x2="100" y2="50"/>`;
      if (m & 4) p += `<line x1="50" y1="50" x2="50" y2="100"/>`;
      if (m & 8) p += `<line x1="50" y1="50" x2="0" y2="50"/>`;
      let c = '';
      if (t.type === 'source') c = `<circle cx="50" cy="50" r="16" fill="#e8b65a"/>`;
      if (t.type === 'relay') c = `<rect x="34" y="34" width="32" height="32" fill="${powered ? '#e8b65a' : '#222'}" stroke="${col}" stroke-width="4"/>`;
      if (m && t.type !== 'source' && t.type !== 'relay') c = `<circle cx="50" cy="50" r="7" fill="${col}"/>`;
      return `<svg viewBox="0 0 100 100" style="transform:rotate(${t.rot * 90}deg)"><g stroke="${col}" stroke-width="12" stroke-linecap="square">${p}</g>${c}</svg>`;
    };
    const solve = () => {
      const pw = new Array(N * N).fill(false);
      const src = tiles.findIndex((t) => t.type === 'source');
      const q = [src]; pw[src] = true;
      const DIR = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
      while (q.length) {
        const i = q.pop(); const x = i % N, y = (i / N) | 0;
        const m = rotm(BASE[tiles[i].type], tiles[i].rot);
        for (const [dx, dy, mine, theirs] of DIR) {
          if (!(m & mine)) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          const j = ny * N + nx;
          if (pw[j]) continue;
          if (rotm(BASE[tiles[j].type], tiles[j].rot) & theirs) { pw[j] = true; q.push(j); }
        }
      }
      return pw;
    };
    const render = () => {
      const pw = solve();
      grid.innerHTML = '';
      tiles.forEach((t, i) => {
        const d = document.createElement('div');
        d.className = 'tile' + (t.fixed ? ' fixed' : '');
        d.innerHTML = svgFor(t, pw[i]);
        if (!t.fixed) d.addEventListener('click', () => { t.rot = (t.rot + 1) % 4; this.game.audio.play('clunk', { vol: 0.15 }); render(); check(); });
        grid.appendChild(d);
      });
      return pw;
    };
    const check = () => {
      const pw = solve();
      const ok = tiles.every((t, i) => t.type !== 'relay' || pw[i]);
      if (ok && !this._circuitDone) {
        this._circuitDone = true;
        this.game.audio.play('chime');
        setTimeout(() => { this.closePanels(); onSolved(); }, 900);
      }
    };
    this._circuitDone = false;
    render();
  }

  // breaker board: switches [{key,label,on}], onFlip(key) -> status text
  openBreaker(switches, onFlip, status) {
    this.openPanel('breaker');
    const box = $('breaker-switches');
    const render = (st) => {
      box.innerHTML = '';
      $('breaker-status').textContent = st || '';
      for (const s of switches()) {
        const d = document.createElement('div');
        d.className = 'brk' + (s.on ? ' on' : '');
        d.innerHTML = `<div class="lever"></div><div class="lbl">${s.key}</div><div class="lbl" style="color:#777;font-size:9px">${s.label}</div>`;
        d.addEventListener('click', () => { const r = onFlip(s.key); render(r); });
        box.appendChild(d);
      }
    };
    render(status);
  }

  openChoice(title, text, options) {
    this.openPanel('choice');
    $('choice-title').textContent = title;
    $('choice-text').innerHTML = text;
    const box = $('choice-options'); box.innerHTML = '';
    for (const o of options) {
      const a = document.createElement('a');
      a.textContent = o.label;
      if (o.danger) a.className = 'danger';
      a.addEventListener('click', () => { this.closePanels(!!o.keepMode); o.action?.(); });
      box.appendChild(a);
    }
  }

  setPauseStats() {
    const s = this.game.session;
    const ch = CHAPTERS.find((c) => c.n === s.chapter);
    $('pause-stats').innerHTML = `Chapter ${s.chapter} — ${ch?.title}<br>Playtime ${formatTime(s.playtime)}<br>Evidence ${s.evidence.length}/5 · Documents ${s.docs.length}<br>Times caught ${s.captures} / ${this.game.difficulty.captures}<br>Difficulty: ${s.difficulty}`;
  }
}
