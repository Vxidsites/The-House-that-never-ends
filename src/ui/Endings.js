import * as THREE from 'three';
import { buildProp, buildKidnapper, buildSilhouette, M } from '../world/Props.js';
import { surfaceMaterial, canvasTexture } from '../world/Textures.js';
import { formatTime } from '../core/util.js';

// Five in-engine ending cinematics: each builds its own small scene, runs a camera path with
// timed events (voice, sound, light), then shows a title card, an epilogue and the credits.
const $ = (id) => document.getElementById(id);
const smooth = (t) => t * t * (3 - 2 * t);

const TITLES = { A: 'Freedom', B: 'The Wrong Exit', C: 'The Final Experiment', D: 'The Truth', E: 'Captured' };

export class Endings {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 600);
    addEventListener('resize', () => { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); });
  }

  async play(letter) {
    const g = this.game;
    if (this.active) return;
    g.mode = 'ending';
    g.input.unlock();
    g.voice.stop();
    g.ui.closePanels(true);
    g.surveillance.closeFeeds(true);
    g.ui.showHUD(false);
    g.ui.setHideOverlay(null);
    g.audio.stopAll();
    await g.ui.fade(true, 1200);
    g.levels.unload();
    g.player.flash.intensity = 0;
    if (letter !== 'E') g.save.recordEnding(letter); else { g.save.profile.endings.E = (g.save.profile.endings.E || 0) + 1; g.save.saveProfile(); }
    g.session.ending = letter;
    this.letter = letter;
    this.run = (this.run || 0) + 1;
    this.root = new THREE.Group();
    g.engine.scene.add(this.root);
    const def = this[letter](g);
    this.def = def;
    this.t = 0;
    this.fired = new Set();
    this.phase = 'film';
    this.active = true;
    g.engine.activeCamera = this.cam;
    this.applyCam(0);
    g.ui.screen('ending');
    $('ending-card').classList.remove('show');
    $('credits-roll').classList.remove('show');
    show($('ending-foot'), false);
    setTimeout(() => g.ui.fade(false, 2500), 300);
  }

  stop() {
    if (!this.active && !this.root) return;
    this.active = false;
    if (this.root) {
      this.root.parent?.remove(this.root);
      this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.root = null;
    }
    this.game.engine.activeCamera = this.game.engine.camera;
    this.game.audio.alarm(false);
    clearInterval(this.birdT);
    this.run = (this.run || 0) + 1;
    $('ending-card').classList.remove('show');
    $('credits-roll').classList.remove('show');
    const roll = $('credits-roll').querySelector('.roll-inner');
    roll.style.transition = 'none'; roll.style.transform = 'translateY(0)';
    show($('ending-foot'), false);
  }

  applyCam(t) {
    const keys = this.def.keys;
    let a = keys[0], b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].t && t <= keys[i + 1].t) { a = keys[i]; b = keys[i + 1]; break; }
    if (t > keys[keys.length - 1].t) a = b;
    const k = a === b ? 1 : smooth((t - a.t) / (b.t - a.t));
    const lerp3 = (p, q) => new THREE.Vector3().fromArray(p).lerp(new THREE.Vector3().fromArray(q), k);
    this.cam.position.copy(lerp3(a.pos, b.pos));
    this.cam.lookAt(lerp3(a.look, b.look));
    if (a.fov && b.fov) { this.cam.fov = a.fov + (b.fov - a.fov) * k; this.cam.updateProjectionMatrix(); }
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const d = this.def;
    if (this.phase === 'film') {
      this.applyCam(this.t);
      for (const [i, ev] of d.events.entries()) if (!this.fired.has(i) && this.t >= ev.t) { this.fired.add(i); ev.fn(); }
      d.update?.(this.t, dt);
      if (this.t >= d.duration) this.showCard();
    } else {
      d.update?.(this.t, dt);
    }
  }

  showCard() {
    const g = this.game;
    this.phase = 'card';
    const s = g.session;
    $('ending-card').querySelector('.letter').textContent = 'Ending ' + this.letter;
    $('ending-card').querySelector('.name').textContent = TITLES[this.letter];
    $('ending-card').querySelector('.epilogue').innerHTML = this.def.epilogue;
    $('ending-card').classList.add('show');
    g.audio.play('stinger', { vol: 0.4 });
    const run = this.run;
    setTimeout(() => { if (this.active && this.run === run) this.rollCredits(); }, 9000);
  }

  rollCredits() {
    const g = this.game, s = g.session, m = s.memory || {};
    $('ending-card').classList.remove('show');
    const found = Object.keys(g.save.profile.endings || {}).sort();
    const hides = Object.values(m.hideType || {}).reduce((a, b) => a + b, 0);
    const fav = Object.entries(m.hideType || {}).sort((a, b) => b[1] - a[1])[0];
    const favName = fav ? { closet: 'wardrobes and cupboards', under: 'under beds and tables', locker: 'lockers' }[fav[0]] : 'nowhere';
    const roll = $('credits-roll').querySelector('.roll-inner');
    roll.innerHTML = `
      <h1 style="font-weight:normal;font-size:40px;margin-bottom:6px">The House Never Ends</h1>
      <p style="color:#777">a game about the rooms we are taught to stay in</p>
      <h4>What he learned about you</h4>
      <p>You hid ${hides} times — mostly ${favName}.<br>You disabled ${m.camsDisabled || 0} of his cameras.<br>He saw you ${m.spotted || 0} times. You got away ${m.escapes || 0} times.<br>He caught you ${s.captures} time${s.captures === 1 ? '' : 's'}.</p>
      <h4>What you learned about him</h4>
      <p>Evidence: ${s.evidence.length} / 5 · Documents: ${s.docs.length}<br>Time in the house: ${formatTime(s.playtime)}<br>Mara: ${s.decisions?.mara === 'freed' ? 'freed' : s.decisions?.mara === 'left' ? 'left behind' : 'never met'}</p>
      <h4>Endings witnessed</h4><p>${found.map((l) => `${l} — ${TITLES[l]}`).join('<br>')}<br><span style="color:#666">${found.length} of 5</span></p>
      <h4>Design, code, story</h4><p>Built for the browser, procedurally — every texture painted in code, every sound synthesised.</p>
      <h4>Rendering</h4><p>three.js</p>
      <h4>Voice</h4><p>Your browser's speech synthesiser</p>
      <h4>Thank you for playing</h4><p>${this.letter === 'A' || this.letter === 'D' ? 'Go outside for a bit.' : 'He\'ll be waiting.'}</p>
      <div style="height:30vh"></div>`;
    $('credits-roll').classList.add('show');
    roll.style.transition = 'none';
    roll.style.transform = 'translateY(0)';
    void roll.offsetHeight;
    const dist = roll.scrollHeight + innerHeight;
    roll.style.transition = `transform ${Math.max(28, dist / 45)}s linear`;
    roll.style.transform = `translateY(-${dist}px)`;
    const run = this.run;
    setTimeout(() => { if (this.active && this.run === run) show($('ending-foot'), true); }, 6000);
  }

  // ---------------- scene helpers ----------------
  sky(top, bottom, sun) {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(top) }, bot: { value: new THREE.Color(bottom) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float t = clamp(vP.y*1.6+0.2,0.0,1.0); gl_FragColor = vec4(mix(bot, top, t),1.0); }',
    });
    const s = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), mat);
    this.root.add(s);
    if (sun) { const d = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: sun, fog: false })); d.position.set(0, 18, -300); this.root.add(d); this.sunDisc = d; }
  }
  floor(key, size, color) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), surfaceMaterial(key, { repeat: size / 4, color }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
    this.root.add(m);
    return m;
  }
  add(model, x, y, z, ry = 0, s = 1, opts) {
    const o = buildProp(model, opts); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); this.root.add(o); return o;
  }
  room(w, d, h, wall, floorKey, ceilKey, skip = []) {
    const g = new THREE.Group();
    const wm = surfaceMaterial(wall, { repeat: 1 });
    const mk = (geo, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; g.add(m); return m; };
    mk(new THREE.PlaneGeometry(w, d), surfaceMaterial(floorKey), 0, 0, 0, -Math.PI / 2);
    mk(new THREE.PlaneGeometry(w, d), surfaceMaterial(ceilKey || 'ceiling'), 0, h, 0, Math.PI / 2);
    if (!skip.includes('back')) mk(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, -d / 2);
    if (!skip.includes('front')) mk(new THREE.PlaneGeometry(w, h), wm, 0, h / 2, d / 2, 0, Math.PI);
    else { // doorway 2m wide in the front wall
      const side = (w - 2) / 2;
      mk(new THREE.PlaneGeometry(side, h), wm, -1 - side / 2, h / 2, d / 2, 0, Math.PI);
      mk(new THREE.PlaneGeometry(side, h), wm, 1 + side / 2, h / 2, d / 2, 0, Math.PI);
      mk(new THREE.PlaneGeometry(2, h - 2.3), wm, 0, 2.3 + (h - 2.3) / 2, d / 2, 0, Math.PI);
    }
    mk(new THREE.PlaneGeometry(d, h), wm, -w / 2, h / 2, 0, 0, Math.PI / 2);
    mk(new THREE.PlaneGeometry(d, h), wm, w / 2, h / 2, 0, 0, -Math.PI / 2);
    this.root.add(g);
    return g;
  }
  light(color, intensity, dist, x, y, z) { const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.set(x, y, z); this.root.add(l); return l; }
  env(bg, fog, amb) {
    const sc = this.game.engine.scene;
    sc.background = new THREE.Color(bg);
    sc.fog = fog ? new THREE.FogExp2(bg, fog) : null;
    this.root.add(new THREE.AmbientLight(amb?.[0] ?? 0x404040, amb?.[1] ?? 0.3));
  }
  say(text, who = 'voss', channel = 'near') { return this.game.voice.say(text, { who, channel }); }
  think(text) { this.game.ui.thought(text); }
  sfx(name, opts) { this.game.audio.play(name, opts); }
  birds() {
    const a = this.game.audio;
    this.birdT = setInterval(() => {
      if (!this.active) return clearInterval(this.birdT);
      const f = 2400 + Math.random() * 1800;
      for (let i = 0; i < 3; i++) a.tone({ wave: 'sine', freq: f, freqEnd: f * (1.2 + Math.random() * 0.4), dur: 0.08, vol: 0.05, when: i * 0.11 });
    }, 900);
  }
  siren() {
    const a = this.game.audio;
    for (let i = 0; i < 6; i++) a.tone({ wave: 'sawtooth', freq: 600, freqEnd: 1100, dur: 0.9, vol: 0.035, filter: 1800, when: i * 1.0 });
  }

  // ---------------- A: FREEDOM ----------------
  A(g) {
    this.env(0x6a5a6a, 0.012, [0xffd8b0, 0.6]);
    this.sky(0x3a4c80, 0xf2a46a, 0xfff0c8);
    const hemi = new THREE.HemisphereLight(0xffd8b8, 0x3a3020, 0.9); this.root.add(hemi);
    const sun = new THREE.DirectionalLight(0xffc890, 1.6); sun.position.set(0, 20, -100); this.root.add(sun);
    this.floor('mud', 400, 0x6a7a4a);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 400), surfaceMaterial('asphalt', { repeat: 4 })); road.rotation.x = -Math.PI / 2; road.rotation.z = Math.PI / 2; road.position.set(0, 0.02, -40); this.root.add(road);
    for (let x = -190; x < 190; x += 8) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.2), M(0xd8c050, 0.6)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.03, -40); this.root.add(l); }
    for (let i = 0; i < 40; i++) { const t = this.add('tree_dead', (Math.random() - 0.5) * 200, 0, -60 - Math.random() * 120, Math.random() * 6, 1.5 + Math.random() * 2); t.traverse((o) => { if (o.material) o.material = M(0x1a1612, 1); }); }
    for (let i = 0; i < 10; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(30 + Math.random() * 30, 15 + Math.random() * 15, 6), M(0x3a3a4a, 1)); h.position.set(-200 + i * 45, 0, -250); this.root.add(h); }
    // the hatch you climbed out of, and the walls of the maze far behind
    this.add('hatch', 0, 0, 6);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(200, 12, 2), surfaceMaterial('concrete', { repeat: 20 })); wall.position.set(0, 6, 70); this.root.add(wall);
    if (g.flag('mara_freed')) { const m = buildSilhouette(false); m.traverse((o) => { o.layers.set(0); if (o.material) o.material = M(0x3a4048, 0.9); }); m.scale.setScalar(0.8); m.position.set(2.2, 0, 1); this.root.add(m); }
    const mara = g.flag('mara_freed');
    const ev = g.session.evidence.length;
    return {
      duration: 34,
      keys: [
        { t: 0, pos: [0, -2.5, 6], look: [0, 10, 5.5] },
        { t: 6, pos: [0, 1.0, 6], look: [0, 8, 3] },
        { t: 11, pos: [0, 1.6, 5.5], look: [-20, 2, -60] },
        { t: 17, pos: [0, 1.6, 4], look: [20, 3, -80] },
        { t: 24, pos: [0, 1.6, -8], look: [0, 6, -300] },
        { t: 34, pos: [0, 1.6, -34], look: [0, 14, -300] },
      ],
      events: [
        { t: 0.5, fn: () => { this.sfx('clunk'); this.sfx('grind', { vol: 0.6 }); } },
        { t: 4, fn: () => this.birds() },
        { t: 6.5, fn: () => this.think('Air. Real air. It smells like wet grass.') },
        { t: 10, fn: () => mara ? this.say('We\'re out. We\'re actually out.', 'mara') : this.think('No walls. Just… sky.') },
        { t: 15, fn: () => this.think('A road. There\'s a road.') },
        { t: 19, fn: () => { this.sfx('elevator', { vol: 0.3 }); } },
        { t: 21, fn: () => mara ? this.say('A car! Wave! Wave at it!', 'mara') : this.think('Headlights. Someone is coming.') },
        { t: 27, fn: () => this.think('It isn\'t a painting.') },
      ],
      epilogue: `The driver was a nurse on her way home from a night shift. She drove ${mara ? 'two children' : 'a boy'} to the police station in her dressing gown.<br><br>${ev >= 3 ? 'What you told them was enough to find the gate. ' : 'They believed you. It took them three days to find the gate. '}${ev >= 5 ? '' : 'By then, the house was empty — and the man who built it was gone.'}<br><br><span style="color:#888">You still sleep with the door open.</span>`,
    };
  }

  // ---------------- B: THE WRONG EXIT ----------------
  B(g) {
    this.env(0x0a0806, 0.04, [0x8090b0, 0.35]);
    const corr = new THREE.Group(); this.root.add(corr);
    const c = this.room(2, 16, 2.8, 'wallpaper_child', 'wood_floor', 'ceiling', ['back']);
    c.position.set(0, 0, -8);
    const r = this.room(6, 6, 2.8, 'wallpaper_child', 'carpet', 'ceiling', ['front']);
    r.position.set(0, 0, -19);
    this.add('bed', -2.2, 0, -19.5, 0);
    this.add('toychest', 2.3, 0, -21.6, 0);
    this.add('desk', 1.8, 0, -16.6, Math.PI);
    this.add('vent_grate', 2.95, 0, -19, -Math.PI / 2);
    const door = this.add('staffdoor', 0, 0, -16.1, 0);
    door.visible = false;
    this.light(0xffc98a, 3, 8, 0, 2.4, -19);
    this.light(0xffe6b8, 5, 10, 0, 2.4, -8);
    const camG = new THREE.Group(); camG.position.set(2.7, 2.5, -21.7); this.root.add(camG);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.32), M(0xc8c6be, 0.5)); head.position.z = 0.15; camG.add(head);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 })); led.position.set(0.05, 0.06, 0.3); camG.add(led);
    camG.rotation.y = -0.6;
    return {
      duration: 30,
      keys: [
        { t: 0, pos: [0, 1.6, 0], look: [0, 1.6, -10] },
        { t: 9, pos: [0, 1.6, -12], look: [0, 1.5, -22] },
        { t: 14, pos: [0, 1.6, -18], look: [-2.2, 0.8, -19.5] },
        { t: 18, pos: [0, 1.6, -18.5], look: [0, 1.4, -15] },
        { t: 23, pos: [0.4, 1.6, -19], look: [2.7, 2.4, -21.7] },
        { t: 30, pos: [0.5, 1.5, -19.2], look: [2.7, 2.5, -21.7] },
      ],
      events: [
        { t: 1, fn: () => this.think('Warm light. It\'s so warm.') },
        { t: 6, fn: () => this.think('Stars on the wallpaper. Blue.') },
        { t: 11, fn: () => this.think('No.') },
        { t: 14.5, fn: () => this.think('This is my room. This is the room.') },
        { t: 16.5, fn: () => { door.visible = true; this.sfx('door_close', { vol: 2 }); this.sfx('unlock', { vol: 1.5 }); } },
        { t: 18.5, fn: () => this.say('Welcome home.', 'voss', 'speaker') },
        { t: 21, fn: () => this.say('Every door goes somewhere, thirteen. Father taught me that.', 'voss', 'speaker') },
        { t: 24, fn: () => { this.sfx('servo', { vol: 2 }); camG.rotation.y = -0.2; } },
        { t: 25.5, fn: () => this.say('Chapter one.', 'voss', 'speaker') },
      ],
      update: (t) => { led.visible = Math.sin(t * 6) > -0.2; },
      epilogue: 'The door he offered was always open. It led exactly where he said it would.<br><br><span style="color:#888">The vent grate has new screws. Longer ones.</span>',
    };
  }

  // ---------------- C: THE FINAL EXPERIMENT ----------------
  C(g) {
    this.env(0x020203, 0.05, [0x303848, 0.25]);
    this.room(10, 10, 5, 'metal_panel', 'grate', 'concrete_floor');
    this.add('chair', 0, 0, 1, Math.PI, 1.4);
    const sub = canvasTexture(256, 192, (c, w, h) => {
      c.fillStyle = '#5d7088'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c8c0b0'; c.fillRect(w * 0.1, h * 0.55, w * 0.5, h * 0.1);
      c.fillStyle = '#111'; c.beginPath(); c.arc(w * 0.32, h * 0.4, 10, 0, 7); c.fill(); c.fillRect(w * 0.29, h * 0.44, 20, 32);
      c.fillStyle = '#9fe'; c.font = 'bold 15px monospace'; c.fillText('SUBJECT 14 — DAY 1', 8, 20);
    });
    const old = canvasTexture(256, 192, (c, w, h) => { c.fillStyle = '#0a120c'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a6'; c.font = '14px monospace'; c.fillText('BLUE ROOM — EMPTY', 8, 20); });
    const screens = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.25), new THREE.MeshStandardMaterial({ map: old, emissive: 0xffffff, emissiveMap: old, emissiveIntensity: 0.9 }));
      m.position.set(-3.6 + i * 1.8, 1.2 + j * 1.35, -4.95);
      this.root.add(m); screens.push(m);
    }
    const red = this.light(0xff2a1a, 0, 10, 0, 4.5, 0);
    this.light(0x6080a0, 2, 10, 0, 3, -3);
    return {
      duration: 32,
      keys: [
        { t: 0, pos: [0, 1.6, 3.5], look: [0, 1.0, 1] },
        { t: 6, pos: [0, 1.6, 2.5], look: [0, 1.2, 0.5] },
        { t: 10, pos: [0, 1.15, 1.05], look: [0, 2.4, -5] },
        { t: 20, pos: [0, 1.12, 1.0], look: [0, 2.6, -5] },
        { t: 32, pos: [0, 1.12, 0.9], look: [-1.5, 2.8, -5] },
      ],
      events: [
        { t: 1, fn: () => this.think('It\'s just a chair. I\'m so tired.') },
        { t: 8, fn: () => { this.sfx('clunk', { vol: 0.6 }); this.sfx('unlock'); } },
        { t: 9, fn: () => this.sfx('unlock') },
        { t: 10.5, fn: () => this.say('There. Doesn\'t that feel better? No more running.', 'voss', 'near') },
        { t: 15, fn: () => this.say('You\'ve finished the maze, thirteen. Now you get to watch someone else learn it.', 'voss', 'near') },
        { t: 20, fn: () => { screens.forEach((s) => { s.material.map = sub; s.material.emissiveMap = sub; s.material.needsUpdate = true; }); this.sfx('static', { dur: 0.6 }); red.intensity = 3; } },
        { t: 22, fn: () => this.say('Subject fourteen arrives on the third. You\'ll know where he should hide. Don\'t tell him.', 'voss', 'near') },
        { t: 27.5, fn: () => this.say('That\'s continuity.', 'voss', 'near') },
      ],
      update: (t) => { if (t > 20) red.intensity = 2 + Math.sin(t * 2) * 1; for (const s of screens) s.material.emissiveIntensity = 0.7 + Math.random() * 0.2; },
      epilogue: 'The chair was comfortable. The screens were always on.<br><br>On the third of November, a boy woke up in a blue room.<br><span style="color:#888">You watched him find the screwdriver. You didn\'t look away.</span>',
    };
  }

  // ---------------- D: THE TRUTH ----------------
  D(g) {
    this.env(0x030304, 0.04, [0x404860, 0.3]);
    this.room(12, 12, 6, 'metal_panel', 'grate', 'concrete_floor');
    const console = this.add('console', 0, 0, -2, 0);
    void console;
    const tx = canvasTexture(256, 160, (c, w, h) => {
      c.fillStyle = '#041008'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fe09a'; c.font = 'bold 18px monospace';
      c.fillText('TRANSMITTING', 14, 34); c.font = '13px monospace'; c.fillText('SESSION 401 · 5/5 FILES', 14, 60); c.fillText('ALL CIVIL EMERGENCY BANDS', 14, 82);
      c.strokeStyle = '#7fe09a'; c.beginPath(); for (let x = 0; x < w; x++) c.lineTo(x, 120 + Math.sin(x * 0.2) * 12 * Math.sin(x * 0.03)); c.stroke();
    });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.9 })); m.position.set(-3.6 + i * 2.4, 2.6, -5.95); this.root.add(m); }
    const blue = this.light(0x2a4aff, 0, 14, -3, 4, 2), redL = this.light(0xff2a2a, 0, 14, 3, 4, 2);
    const sky = this.light(0xfff0d0, 0, 20, 0, 5.8, 3);
    const hatch = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    hatch.rotation.x = Math.PI / 2; hatch.position.set(0, 5.98, 3); this.root.add(hatch);
    const k = buildKidnapper(); k.position.set(-4.5, 0, 4.5); k.rotation.y = 2.4; k.visible = false; this.root.add(k);
    this.light(0x7fe09a, 2, 8, 0, 2, -3);
    let police = false;
    return {
      duration: 46,
      keys: [
        { t: 0, pos: [0, 1.6, 1.5], look: [0, 1.6, -6] },
        { t: 8, pos: [0, 1.6, 0.5], look: [0, 2.6, -6] },
        { t: 22, pos: [0.5, 1.6, 0.5], look: [-4, 1.6, 4] },
        { t: 32, pos: [0.5, 1.6, 1], look: [-4.5, 1.8, 4.5] },
        { t: 38, pos: [0.5, 1.6, 2], look: [0, 6, 3] },
        { t: 46, pos: [0, 2.2, 2.8], look: [0, 8, 3] },
      ],
      events: [
        { t: 0.5, fn: () => { this.sfx('static', { dur: 1.5 }); this.think('The tape slides in. A red light. TRANSMITTING.') } },
        { t: 3, fn: () => g.voice.sayLines([
          { text: 'Where does the door go, Adrian?', who: 'tape', channel: 'tape' },
          { text: 'To another room.', who: 'child', channel: 'tape' },
          { text: 'Is there an outside?', who: 'tape', channel: 'tape' },
          { text: "There's a road. I saw it from the roof. There's a road, and cars on it.", who: 'child', channel: 'tape' },
        ]) },
        { t: 20, fn: () => { k.visible = true; this.sfx('step_heavy', { vol: 1.5 }); } },
        { t: 22, fn: () => this.say('Turn it off.', 'voss', 'near') },
        { t: 25, fn: () => this.say('…That\'s my voice. I was so small.', 'voss', 'near') },
        { t: 28.5, fn: () => this.say('He told me it was a painting.', 'voss', 'near') },
        { t: 31, fn: () => { police = true; this.siren(); } },
        { t: 32.5, fn: () => this.say('It was a road, wasn\'t it. It was always a road.', 'voss', 'near') },
        { t: 37, fn: () => { this.sfx('clunk', { vol: 2 }); this.sfx('grind'); hatch.visible = false; sky.intensity = 30; this.birds(); } },
        { t: 39, fn: () => this.think('Voices above. Flashlights. Someone is calling a name — mine.') },
      ],
      update: (t) => { if (police) { const p = Math.sin(t * 9) > 0; blue.intensity = p ? 8 : 0; redL.intensity = p ? 0 : 8; } },
      epilogue: `Session 401 played on every emergency band in three counties for forty minutes before anyone found the transmitter.<br><br>They found the house. They found the maze, and the facility under it, and eleven names.${g.flag('mara_freed') ? ' They found Mara at the shaft, holding the hatch, still waiting for you.' : ' They found Mara in cell 12.'}<br><br>They found Adrian Voss on the roof of the blue-room house, looking at the road.<br><span style="color:#888">He didn't run. He said he wanted to see where it went.</span>`,
    };
  }

  // ---------------- E: CAPTURED ----------------
  E(g) {
    this.env(0x040406, 0.05, [0x506080, 0.3]);
    this.room(5, 5, 2.8, 'wallpaper_child', 'carpet');
    this.add('bed', -1.6, 0, 0, 0);
    this.add('toychest', 1.8, 0, -2.2, 0);
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), M(0x3a3e3c, 0.4, 0.8)); b.position.set(-0.6 + i * 0.2, 1.2, 2.45); this.root.add(b); }
    const k = buildKidnapper(); k.position.set(1.2, 0, 1.2); k.rotation.y = -2.3; this.root.add(k);
    const P = k.userData.parts; P.legL.rotation.x = -1.4; P.legR.rotation.x = -1.4; k.position.y = -0.45;
    this.add('chair', 1.2, 0, 1.3, -2.3);
    const l = this.light(0xffc98a, 1.8, 7, 0, 2.4, 0);
    const n = g.session.captures;
    return {
      duration: 24,
      keys: [
        { t: 0, pos: [-1.6, 0.75, -0.6], look: [-1.6, 2.8, 0.4] },
        { t: 5, pos: [-1.6, 0.8, -0.5], look: [0.5, 1.2, 1.0] },
        { t: 14, pos: [-1.5, 0.9, -0.4], look: [1.2, 1.6, 1.2] },
        { t: 24, pos: [-1.4, 0.95, -0.3], look: [0, 1.4, 2.45] },
      ],
      events: [
        { t: 1, fn: () => this.think('The blue room. Again.') },
        { t: 5.5, fn: () => this.say('You made the same mistakes I did, thirteen.', 'voss', 'near') },
        { t: 9.5, fn: () => this.say(`${n} times. I wrote every one of them down.`, 'voss', 'near') },
        { t: 13, fn: () => this.say('The bars are new. You understand why.', 'voss', 'near') },
        { t: 17.5, fn: () => this.say('Again. From the beginning.', 'voss', 'near') },
        { t: 21, fn: () => { l.intensity = 0; this.sfx('clunk'); } },
      ],
      epilogue: 'SUBJECT 13.<br>House: passed. Maze: —.<br><b>Continued.</b><br><br><span style="color:#888">Try to be harder to find. He learns. So can you.</span>',
    };
  }
}

function show(el, on) { el.classList.toggle('hidden', !on); }
