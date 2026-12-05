import * as THREE from 'three';
import { buildKidnapper, poseFigure } from '../world/Figure.js';
import { angleDiff, clamp, weightedPick, damp } from '../core/util.js';

// States: idle, patrol, investigate, search, chase, monitor, settrap, repair, guard, scripted, capture
const SPEED = { patrol: 1.35, investigate: 2.0, search: 1.6, monitor: 1.5, settrap: 1.6, repair: 1.7, guard: 1.5, scripted: 1.4, return: 1.4 };

export class Kidnapper {
  constructor(game) {
    this.game = game;
    this.model = buildKidnapper();
    this.model.visible = false;
    this.pose = this.model.userData.pose;
    this.attack = null; // { raise, stab, reach } driven by the capture scene
    this.torch = new THREE.SpotLight(0xffe2b0, 0, 16, 0.42, 0.6, 1.4);
    this.torch.position.set(-0.3, 1.25, 0.3);
    this.torch.target.position.set(0.3, 0.2, 6);
    this.model.add(this.torch, this.torch.target);
    this.active = false;
    this.pos = { x: 0, z: 0 };
    this.yaw = 0;
    this.state = 'idle';
    this.awareness = 0;
    this.path = null; this.pathI = 0;
    this.stepAcc = 0; this.walkPh = 0; this.speed = 0;
    this.senseT = 0; this.repathT = 0;
    this.tasks = [];
    this.lastKnown = null;
    this.lostT = 0;
    this.grace = 0;
    this.waitT = 0;
    this.lookPh = 0;
    this.doorWait = 0;
  }

  get level() { return this.game.level; }
  get diff() { return this.game.difficulty; }

  attach(level) {
    level.root.add(this.model);
    this.active = false;
    this.model.visible = false;
    this.tasks = [];
  }

  spawn(x, z, state = 'patrol', opts = {}) {
    this.active = true;
    this.model.visible = true;
    this.pos.x = x; this.pos.z = z;
    this.yaw = opts.yaw ?? 0;
    this.awareness = 0;
    this.grace = opts.grace ?? 4;
    this.path = null;
    this.tasks = [];
    this.torch.intensity = this.level.def.aiTorch ? 14 : 0;
    this.setState(state, opts);
    this.sync();
  }

  despawn() {
    this.active = false;
    this.model.visible = false;
    this.game.audio.setChase(false);
  }

  setState(s, data = {}) {
    const prev = this.state;
    this.state = s;
    this.stateT = 0;
    this.data = data;
    this.path = null;
    this.arrived = false;
    this.taskStarted = false;
    if (s === 'chase') {
      this.game.audio.setChase(true);
      if (prev !== 'chase') {
        this.game.audio.play('stinger');
        this.game.dialogue.say('spotted', {}, { channel: 'near', chance: 0.7 });
        this.game.director.record('spotted');
      }
    } else if (prev === 'chase') {
      this.game.audio.setChase(false);
    }
    if (s === 'investigate' || s === 'search') this.waitT = 0;
    if (s === 'search') this.buildSearch(data.at || this.lastKnown || this.pos);
    if (s === 'patrol') this.waitT = 0;
    this.game.bus.emit('ai-state', s);
  }

  // ---------------- movement ----------------
  goTo(x, z) {
    const L = this.level;
    const [sx, sz] = L.toCell(this.pos.x, this.pos.z), [tx, tz] = L.toCell(x, z);
    const p = L.findPath(sx, sz, tx, tz);
    this.path = p; this.pathI = p && p.length > 1 ? 1 : 0;
    this.dest = { x, z };
    return !!p;
  }

  // returns true when arrived
  follow(dt, speed) {
    const L = this.level;
    if (!this.path) { this.speed = damp(this.speed, 0, 8, dt); return true; }
    if (this.doorWait > 0) { this.doorWait -= dt; this.speed = 0; return false; }
    if (this.pathI >= this.path.length) {
      // final approach to exact destination
      const dx = this.dest.x - this.pos.x, dz = this.dest.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.25) { this.path = null; this.speed = 0; return true; }
      return this.stepToward(this.dest.x, this.dest.z, speed, dt, d);
    }
    const ci = this.path[this.pathI];
    const cx = ci % L.w, cz = (ci / L.w) | 0;
    const c = L.center(cx, cz);
    // stairs/links: teleport if next node isn't adjacent
    const [mx, mz] = L.toCell(this.pos.x, this.pos.z);
    if (Math.abs(cx - mx) > 1 || Math.abs(cz - mz) > 1) {
      this.pos.x = c.x; this.pos.z = c.z; this.pathI++;
      this.game.audio.play('door_close', { pos: { x: c.x, y: 1, z: c.z }, vol: 0.6, occluded: true });
      return false;
    }
    // doors
    const ents = L.cellEnts?.get(ci);
    if (ents) for (const e of ents) {
      if (e.type === 'door' && !e.open) {
        if (e.aiOpen()) { this.doorWait = 0.55; return false; }
        this.path = null; return true;
      }
    }
    // string pulling: skip ahead if the next-next node is directly visible & close
    if (this.pathI + 1 < this.path.length) {
      const ni = this.path[this.pathI + 1];
      const n = L.center(ni % L.w, (ni / L.w) | 0);
      if (Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < L.S * 1.6 && L.los(this.pos.x, this.pos.z, n.x, n.z) && !(L.cellEnts?.get(ni)?.some((e) => e.type === 'door' && !e.open))) {
        const d0 = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
        if (d0 < L.S * 0.6) { this.pathI++; return false; }
      }
    }
    const d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
    if (d < 0.2) { this.pathI++; if (this.pathI >= this.path.length && !this.dest) { this.path = null; return true; } return false; }
    this.stepToward(c.x, c.z, speed, dt, d);
    return false;
  }

  stepToward(x, z, speed, dt, d) {
    if (!(d > 1e-4)) return false;
    const dx = x - this.pos.x, dz = z - this.pos.z;
    const want = Math.atan2(dx, dz);
    this.yaw += angleDiff(this.yaw, want) * Math.min(1, dt * 7);
    this.speed = damp(this.speed, speed, 6, dt);
    const step = Math.min(d, this.speed * dt);
    this.pos.x += (dx / d) * step; this.pos.z += (dz / d) * step;
    this.stepAcc += step;
    const stride = this.speed > 3 ? 1.1 : 0.8;
    if (this.stepAcc > stride) {
      this.stepAcc = 0;
      const p = this.game.player.pos;
      const occl = !this.level.los(this.pos.x, this.pos.z, p.x, p.z);
      this.game.audio.play('step_heavy', { pos: { x: this.pos.x, y: 0.2, z: this.pos.z }, vol: this.speed > 3 ? 1.1 : 0.7, occluded: occl, ref: 2.2, rolloff: 1.1 });
    }
    return false;
  }

  faceToward(x, z, dt, rate = 4) {
    this.yaw += angleDiff(this.yaw, Math.atan2(x - this.pos.x, z - this.pos.z)) * Math.min(1, dt * rate);
  }

  // ---------------- senses ----------------
  sense(dt) {
    const g = this.game, p = g.player, L = this.level;
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    let seeing = false;
    if (!p.hidden && this.grace <= 0) {
      const zone = L.zoneAt(p.pos.x, p.pos.z);
      const dark = zone.dark && !p.flashOn;
      const range = (dark ? 7 : 15) * this.diff.vision;
      const ang = Math.abs(angleDiff(this.yaw, Math.atan2(dx, dz)));
      const fov = dist < 3 ? 1.5 : 0.95;
      if (dist < range && ang < fov && L.los(this.pos.x, this.pos.z, p.pos.x, p.pos.z)) {
        seeing = true;
        let f = 1.6 * this.diff.vision;
        if (p.crouching) f *= 0.55;
        if (p.speedNow < 0.3) f *= 0.6;
        if (p.flashOn) f *= 1.7;
        if (dark) f *= 0.5;
        f *= clamp(1.4 - dist / range, 0.25, 1.4);
        if (this.state === 'chase' || this.state === 'search') f *= 2.2;
        this.awareness += f * dt;
      }
      if (dist < 1.4) { seeing = true; this.awareness = 1.2; }
    }
    if (!seeing) this.awareness = Math.max(0, this.awareness - dt * 0.22);
    this.seeing = seeing;
    if (seeing && this.awareness >= 1) {
      this.lastKnown = { x: p.pos.x, z: p.pos.z };
      this.lostT = 0;
      if (this.state !== 'chase' && this.state !== 'capture' && this.state !== 'scripted') this.setState('chase');
    }
    g.ui.setAwareness(Math.min(1, this.awareness), this.state === 'chase');
  }

  hear(n) {
    if (!this.active || this.state === 'capture' || this.state === 'scripted' || this.state === 'chase') return;
    const L = this.level;
    const d = Math.hypot(n.x - this.pos.x, n.z - this.pos.z);
    let radius = n.radius * this.diff.hearing;
    if (!L.los(this.pos.x, this.pos.z, n.x, n.z)) radius *= 0.6;
    if (d > radius) return;
    const err = Math.min(3, d * 0.12);
    const at = { x: n.x + (Math.random() - 0.5) * err, z: n.z + (Math.random() - 0.5) * err };
    this.game.director.suspicion = clamp(this.game.director.suspicion + n.radius / 40, 0, 1);
    if (this.state === 'search') { this.buildSearch(at); return; }
    this.lastKnown = at;
    if (n.radius > 9 && Math.random() < 0.5) this.game.dialogue.say(n.type === 'trap' ? 'trap_sprung' : 'noise', {}, { channel: 'near', chance: 0.5 });
    this.setState('investigate', { at, loud: n.radius > 9 });
  }

  // camera saw the player (relayed by surveillance)
  alertedByCamera(cam, pos) {
    if (!this.active || this.state === 'chase' || this.state === 'capture' || this.state === 'scripted') return;
    this.lastKnown = { ...pos };
    this.setState('investigate', { at: pos, loud: true, run: true });
  }

  buildSearch(at) {
    const g = this.game, L = this.level, dir = g.director;
    const spots = L.entities.filter((e) => e.type === 'hide' && Math.hypot(e.obj.position.x - at.x, e.obj.position.z - at.z) < 10);
    const n = clamp(1 + Math.round(dir.suspicion * 2 + dir.aggression), 1, 3);
    const chosen = [];
    const pool = [...spots];
    for (let i = 0; i < n && pool.length; i++) {
      const s = weightedPick(pool, (e) => dir.hideWeight(e) * (e === this.sawHide ? 12 : 1) / (1 + Math.hypot(e.obj.position.x - at.x, e.obj.position.z - at.z) * 0.15));
      chosen.push(s); pool.splice(pool.indexOf(s), 1);
    }
    this.tasks = chosen.map((s) => ({ kind: 'check', spot: s }));
    // also wander around the point
    for (let i = 0; i < 2; i++) {
      const [cx, cz] = L.toCell(at.x + (Math.random() - 0.5) * 8, at.z + (Math.random() - 0.5) * 8);
      const o = L.nearestOpen(cx, cz, 2);
      if (o) { const c = L.center(o[0], o[1]); this.tasks.splice(Math.floor(Math.random() * (this.tasks.length + 1)), 0, { kind: 'look', x: c.x, z: c.z }); }
    }
    // a spot he actually watched the player enter is always checked first
    if (this.sawHide) {
      this.tasks = this.tasks.filter((t) => t.spot !== this.sawHide);
      this.tasks.unshift({ kind: 'check', spot: this.sawHide });
    }
    this.searchT = 0;
    this.taskStarted = false;
    if (this.state === 'search' || this.state === 'investigate') this.game.dialogue.say('search_start', {}, { channel: 'near', chance: 0.6 });
  }

  // ---------------- main update ----------------
  update(dt) {
    if (!this.active) return;
    this.stateT += dt;
    this.grace = Math.max(0, this.grace - dt);
    this.senseT -= dt;
    if (this.senseT <= 0 && this.state !== 'capture' && !(this.state === 'scripted' && this.data.blind)) { this.sense(0.1); this.senseT = 0.1; }
    const p = this.game.player;
    // saw the player duck into a hiding spot
    if (p.hidden && this.seeing === false && this.awareness > 0.55 && !this.sawHide && this.lastSeenHide !== p.hidden) {
      if (this.level.los(this.pos.x, this.pos.z, p.hidden.obj.position.x, p.hidden.obj.position.z)) {
        this.sawHide = p.hidden; this.lastSeenHide = p.hidden;
        if (!['chase', 'search', 'capture', 'scripted'].includes(this.state)) this.setState('search', { at: { x: p.hidden.exitPos.x, z: p.hidden.exitPos.z } });
      }
    }
    const S = this.state;
    if (S === 'idle') {
      this.speed = 0;
      if (this.stateT > (this.data.time || 2)) this.setState('patrol');
    } else if (S === 'patrol') this.updPatrol(dt);
    else if (S === 'investigate') this.updInvestigate(dt);
    else if (S === 'search') this.updSearch(dt);
    else if (S === 'chase') this.updChase(dt);
    else if (S === 'monitor') this.updMonitor(dt);
    else if (S === 'settrap' || S === 'repair' || S === 'guard') this.updTask(dt);
    else if (S === 'scripted') {
      if (!this.path && this.data.to && !this.data.started) { this.data.started = true; this.goTo(this.data.to.x, this.data.to.z); }
      if (this.follow(dt, this.data.speed || SPEED.scripted)) {
        if (this.data.face) this.faceToward(this.data.face.x, this.data.face.z, dt);
        if (!this.data.done) { this.data.done = true; this.data.onArrive?.(); }
      }
    } else if (S === 'capture') { this.speed = 0; this.faceToward(p.pos.x, p.pos.z, dt, 8); }
    this.sync(dt);
  }

  updPatrol(dt) {
    if (this.tasks.length) { const t = this.tasks.shift(); this.setState(t.kind, t); return; }
    if (!this.path) {
      if (this.waitT > 0) {
        this.waitT -= dt;
        this.lookPh += dt;
        this.yaw += Math.sin(this.lookPh * 1.3) * dt * 0.9;
        this.speed = damp(this.speed, 0, 8, dt);
        return;
      }
      const target = this.game.director.nextPatrolPoint(this);
      if (!target) { this.waitT = 2; return; }
      if (target.monitor) { this.setState('monitor', target); return; }
      if (!this.goTo(target.x, target.z)) this.waitT = 1;
      return;
    }
    if (this.follow(dt, SPEED.patrol * this.diff.speed)) { this.path = null; this.waitT = 1.5 + Math.random() * 3; }
  }

  updInvestigate(dt) {
    const at = this.data.at;
    if (!this.path && !this.arrived) { if (!this.goTo(at.x, at.z)) { this.setState('patrol'); return; } this.arrived = false; }
    if (!this.arrived) {
      const sp = (this.data.run ? 2.6 : SPEED.investigate) * this.diff.speed;
      if (this.follow(dt, sp)) { this.arrived = true; this.waitT = 2.5; }
      return;
    }
    this.waitT -= dt; this.lookPh += dt;
    this.yaw += Math.sin(this.lookPh * 2) * dt * 1.6;
    this.speed = damp(this.speed, 0, 8, dt);
    if (this.waitT <= 0) {
      this.arrived = false;
      const dir = this.game.director;
      if (this.data.loud || dir.suspicion > 0.35 || Math.random() < 0.4 + dir.aggression * 0.4) this.setState('search', { at });
      else this.setState('patrol');
    }
  }

  updSearch(dt) {
    this.searchT += dt;
    if (!this.tasks.length || this.searchT > 40) {
      if (this.searchT > 2) this.game.dialogue.say('lost', {}, { channel: 'near', chance: 0.6 });
      this.sawHide = null;
      this.game.director.suspicion *= 0.6;
      this.setState('patrol');
      return;
    }
    const t = this.tasks[0];
    if (t.kind === 'check') {
      const s = t.spot;
      const target = s.exitPos;
      if (!this.taskStarted) { this.taskStarted = true; this.goTo(target.x, target.z); this.checkT = 0; }
      if (this.path) { this.follow(dt, SPEED.search * this.diff.speed * (this.sawHide === s ? 1.3 : 1)); return; }
      this.faceToward(s.obj.position.x, s.obj.position.z, dt, 6);
      this.checkT += dt;
      if (this.checkT === dt) this.game.audio.play('breath', { pos: { x: this.pos.x, y: 1.7, z: this.pos.z } });
      if (this.checkT > 1.4) {
        this.game.audio.play(s.kind === 'under' ? 'search' : 'door_open', { pos: s.obj.position });
        if (this.game.player.hidden === s) { this.capture(); return; }
        this.tasks.shift(); this.taskStarted = false;
        if (this.sawHide === s) this.sawHide = null;
      }
    } else if (t.kind === 'look') {
      if (!this.taskStarted) { this.taskStarted = true; this.goTo(t.x, t.z); this.checkT = 0; }
      if (this.path) { this.follow(dt, SPEED.search * this.diff.speed); return; }
      this.checkT += dt; this.lookPh += dt;
      this.yaw += Math.sin(this.lookPh * 2.2) * dt * 1.8;
      this.speed = damp(this.speed, 0, 8, dt);
      if (this.checkT > 1.8) { this.tasks.shift(); this.taskStarted = false; }
    }
  }

  updChase(dt) {
    const p = this.game.player;
    if (p.hidden) {
      // ducked out of sight: if we watched it happen we go straight there
      const spot = this.sawHide || (this.seeing ? p.hidden : null);
      this.lastKnown = spot ? { x: spot.exitPos.x, z: spot.exitPos.z } : this.lastKnown;
      this.setState('search', { at: this.lastKnown });
      return;
    }
    if (this.seeing) { this.lastKnown = { x: p.pos.x, z: p.pos.z }; this.lostT = 0; } else this.lostT += dt;
    this.repathT -= dt;
    if (this.repathT <= 0 || !this.path) { this.repathT = 0.35; this.goTo(this.lastKnown.x, this.lastKnown.z); }
    const dist = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    if (this.seeing && dist < 2.2 && this.level.los(this.pos.x, this.pos.z, p.pos.x, p.pos.z)) {
      this.stepToward(p.pos.x, p.pos.z, this.diff.chase, dt, dist);
    } else {
      this.follow(dt, this.diff.chase);
    }
    if (dist < 0.95 && this.grace <= 0) { this.capture(); return; }
    if (this.lostT > 3.5) { this.setState('search', { at: this.lastKnown }); this.game.director.record('escapedChase'); }
  }

  updMonitor(dt) {
    const d = this.data;
    if (!d.arrived) {
      if (!this.path && !d.started) { d.started = true; if (!this.goTo(d.x, d.z)) { this.setState('patrol'); return; } }
      if (this.follow(dt, SPEED.monitor * this.diff.speed)) { d.arrived = true; d.t = 9 + Math.random() * 6; this.game.surveillance.monitoring = true; }
      return;
    }
    if (d.face) this.faceToward(d.face.x, d.face.z, dt);
    this.speed = 0;
    d.t -= dt;
    if (d.t <= 0) { this.game.surveillance.monitoring = false; this.setState('patrol'); }
  }

  updTask(dt) {
    const d = this.data;
    if (!d.arrived) {
      if (!this.path && !d.started) { d.started = true; if (!this.goTo(d.x, d.z)) { this.setState('patrol'); return; } }
      if (this.follow(dt, SPEED[this.state] * this.diff.speed)) { d.arrived = true; d.t = d.time || 2.5; }
      return;
    }
    this.speed = 0;
    if (d.face) this.faceToward(d.face.x, d.face.z, dt);
    d.t -= dt;
    if (d.t <= 0) { d.onDone?.(); this.setState('patrol'); }
  }

  capture() {
    if (this.state === 'capture') return;
    this.setState('capture');
    this.game.onCaptured();
  }

  queueTask(kind, data) {
    if (!this.active) return;
    if (this.tasks.some((t) => t.kind === kind)) return;
    this.tasks.push({ kind, ...data });
  }

  // ---------------- visuals ----------------
  sync(dt = 0) {
    const m = this.model;
    m.position.set(this.pos.x, 0, this.pos.z);
    m.rotation.y = this.yaw;
    const p = this.pose;
    p.t += dt;
    this.walkPh += dt * this.speed * 3.4;
    p.walk = this.walkPh;
    p.speed = damp(p.speed, this.speed / 1.6, 8, dt || 0.016);
    const checking = this.state === 'search' && !this.path && this.tasks[0]?.kind === 'check';
    p.lean = damp(p.lean, checking ? 0.45 : this.state === 'chase' ? 0.15 : 0, 4, dt || 0.016);
    p.look = this.state === 'search' || this.state === 'investigate' ? Math.sin(p.t * 0.9) * 0.6 : damp(p.look, 0, 3, dt || 0.016);
    const at = this.attack;
    p.raise = at ? at.raise : damp(p.raise, this.state === 'chase' ? 0.15 : 0, 5, dt || 0.016);
    p.stab = at ? at.stab : 0;
    p.reach = at ? at.reach || 0 : 0;
    poseFigure(m, p);
  }
}
