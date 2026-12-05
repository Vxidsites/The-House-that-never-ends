import { clamp, weightedPick } from '../core/util.js';

// The "brain behind the walls": remembers how the player behaves (persisted in the save),
// biases the kidnapper's patrols & searches, places traps on favourite routes,
// reacts to disabled cameras, and paces tension. Everything is capped by difficulty.
export class Director {
  constructor(game) {
    this.game = game;
    this.suspicion = 0;
    this.heat = null;
    this.areaT = 0;
    this.areaName = null;
    this.trapT = 45;
    this.idleT = 90;
    this.remarks = [];
    this.traps = 0;
  }

  get mem() {
    const s = this.game.session;
    if (!s.memory) s.memory = {};
    const m = s.memory;
    m.hideUse ||= {}; m.hideType ||= {}; m.camsDisabled ||= 0; m.noise ||= 0; m.spotted ||= 0;
    m.shortcut ||= {}; m.secrets ||= []; m.traps ||= 0; m.escapes ||= 0;
    return m;
  }

  get learn() { return this.game.difficulty.learn; }

  // 0..1: how hard he pushes. Rises with chapter and with what he's learned.
  get aggression() {
    const m = this.mem;
    const ch = this.game.session.chapter || 1;
    const learned = (m.camsDisabled * 0.04 + m.spotted * 0.03 + m.escapes * 0.02 + Math.min(m.noise, 30) * 0.004) * this.learn;
    return clamp(0.1 + ch * 0.1 + Math.min(learned, this.game.difficulty.learnCap), 0, 0.95);
  }

  onLevel(level) {
    this.heat = new Float32Array(level.w * level.h);
    this.suspicion = 0;
    this.areaT = 0;
    this.traps = 0;
    this.trapT = 50;
    this.camResponse = 0;
  }

  onStep(x, z, sprint) {
    if (!this.heat) return;
    const L = this.game.level;
    const [cx, cz] = L.toCell(x, z);
    if (!L.inBounds(cx, cz)) return;
    this.heat[L.idx(cx, cz)] += sprint ? 1.4 : 1;
  }

  hideWeight(spot) {
    const m = this.mem;
    const k = Math.min(this.learn, 1.6);
    return 1 + (m.hideUse[spot.id] || 0) * 1.6 * k + (m.hideType[spot.kind] || 0) * 0.35 * k;
  }

  recordHide(e) {
    const m = this.mem;
    m.hideUse[e.id] = (m.hideUse[e.id] || 0) + 1;
    m.hideType[e.kind] = (m.hideType[e.kind] || 0) + 1;
    const n = m.hideType[e.kind];
    if (n === 4 || n === 9) this.remarks.push('hide_' + (e.kind === 'locker' ? 'locker' : e.kind === 'under' ? 'under' : 'closet'));
  }

  recordCamDisabled(cam) {
    const g = this.game, m = this.mem;
    m.camsDisabled++;
    g.dialogue.say('cam_disabled', {}, { delay: 1.5, force: m.camsDisabled <= 3 });
    // security response: a backup camera comes online, he walks to repair, patrols speed up
    this.camResponse++;
    if (this.camResponse >= 2) { const b = g.surveillance.activateBackup(); if (b) g.ui.thought('Somewhere nearby, a motor whirs to life.'); }
    if (g.ai.active) {
      const L = g.level;
      const c = L.center(cam.spec.at[0], cam.spec.at[1]);
      g.ai.queueTask('repair', { x: c.x, z: c.z, time: 3.5, face: cam.obj.position, onDone: () => { if (cam.disabled) g.surveillance.repair(cam); } });
    }
  }

  record(evt, data) {
    const m = this.mem;
    switch (evt) {
      case 'noise': m.noise++; break;
      case 'spotted': m.spotted++; break;
      case 'escapedChase': m.escapes++; break;
      case 'trapSprung': m.traps++; break;
      case 'wrongCode': this.game.dialogue.say('wrong_code', {}, { chance: 0.4 }); break;
      case 'shortcut':
        m.shortcut[data] = (m.shortcut[data] || 0) + 1;
        if (m.shortcut[data] === 3) this.remarks.push('shortcut');
        break;
      case 'secret':
        if (!m.secrets.includes(data)) { m.secrets.push(data); if (this.game.dialogue.has('secret_' + data)) this.remarks.push('secret_' + data); }
        break;
      default: break;
    }
  }

  // Patrol target selection, biased toward the player's habits.
  nextPatrolPoint(ai) {
    const g = this.game, L = g.level;
    const pts = L.def.patrol || [];
    const r = Math.random();
    const ag = this.aggression;
    // sometimes go and watch the monitors
    if (L.def.monitorPoint && r < 0.12) {
      const mp = L.def.monitorPoint;
      const c = L.center(mp.at[0], mp.at[1]);
      const f = L.center(mp.face[0], mp.face[1]);
      return { monitor: true, x: c.x, z: c.z, face: f };
    }
    // patrol the player's favourite routes
    const hot = this.hottest();
    if (hot && r < 0.12 + ag * 0.3) { const c = L.center(hot[0], hot[1]); return { x: c.x, z: c.z }; }
    // drift toward the player's area if they linger too long
    if (this.areaT > 80 && r < 0.5) {
      const p = g.player.pos;
      return { x: p.x + (Math.random() - 0.5) * 8, z: p.z + (Math.random() - 0.5) * 8 };
    }
    if (!pts.length) return null;
    const cur = L.toCell(ai.pos.x, ai.pos.z);
    const pt = weightedPick(pts, (q) => {
      const d = Math.hypot(q[0] - cur[0], q[1] - cur[1]);
      return d < 2 ? 0.05 : 1 + (q[2] || 0);
    });
    const c = L.center(pt[0], pt[1]);
    return { x: c.x, z: c.z };
  }

  hottest() {
    if (!this.heat) return null;
    const L = this.game.level;
    let best = -1, bv = 18;
    for (let i = 0; i < this.heat.length; i++) if (this.heat[i] > bv) { bv = this.heat[i]; best = i; }
    if (best < 0) return null;
    return [best % L.w, (best / L.w) | 0, bv];
  }

  update(dt) {
    const g = this.game;
    if (!this.heat) return;
    // decay route memory slowly
    const k = Math.pow(0.996, dt);
    for (let i = 0; i < this.heat.length; i++) this.heat[i] *= k;
    this.suspicion = Math.max(0, this.suspicion - dt * 0.01);
    // time spent in one area
    const zone = g.level.zoneAt(g.player.pos.x, g.player.pos.z);
    const name = zone.name || 'default';
    if (name !== this.areaName) { this.areaName = name; this.areaT = 0; } else this.areaT += dt;
    if (this.areaT > 120 && this.areaT - dt <= 120 && g.ai.active) g.dialogue.say('taking_long', {}, { chance: 0.8 });
    // traps on favourite routes
    this.trapT -= dt;
    if (this.trapT <= 0) {
      this.trapT = 40 / (0.5 + this.aggression);
      const hot = this.hottest();
      if (hot && g.ai.active && this.traps < 2 + Math.round(this.aggression * 2) && hot[2] > 26 && g.level.def.traps !== false) {
        const L = g.level;
        const p = g.player.pos;
        const c = L.center(hot[0], hot[1]);
        if (Math.hypot(c.x - p.x, c.z - p.z) > 6) {
          this.traps++;
          this.heat[L.idx(hot[0], hot[1])] = 0;
          g.ai.queueTask('settrap', { x: c.x, z: c.z, time: 2.5, onDone: () => { g.placeTrap(hot[0], hot[1]); this.remarks.push('route'); } });
        }
      }
    }
    // occasional idle commentary & queued remarks
    this.idleT -= dt;
    if (this.remarks.length && !g.voice.busy && g.dialogue.ready) {
      g.dialogue.say(this.remarks.shift(), {}, { force: true });
    } else if (this.idleT <= 0) {
      this.idleT = 100 + Math.random() * 80;
      if (!g.voice.busy && g.level.def.speakers !== false) g.dialogue.say('idle', {}, { chance: 0.6 });
    }
  }
}
