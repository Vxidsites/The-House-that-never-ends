import * as THREE from 'three';
import { clamp } from '../core/util.js';

// The capture sequence: he closes the gap, grabs you, raises the knife, strikes twice,
// and you go down looking up at him. Drives the AI rig and the player camera directly.
const ease = (t) => t * t * (3 - 2 * t);
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

export class KnifeScene {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.blood = document.getElementById('blood');
  }

  start() {
    const g = this.game, p = g.player, ai = g.ai;
    this.active = true;
    this.t = 0;
    this.fired = new Set();
    const cam = g.engine.camera;
    this.eye = new THREE.Vector3(p.pos.x, p.eye, p.pos.z);
    // he ends up right in front of you
    let dx = ai.pos.x - p.pos.x, dz = ai.pos.z - p.pos.z;
    let d = Math.hypot(dx, dz);
    if (d < 0.05) { dx = -Math.sin(p.yaw); dz = -Math.cos(p.yaw); d = 1; }
    this.dir = { x: dx / d, z: dz / d };
    this.aiFrom = { x: ai.pos.x, z: ai.pos.z };
    this.aiTo = { x: p.pos.x + this.dir.x * 1.15, z: p.pos.z + this.dir.z * 1.15 };
    this.yaw0 = p.yaw;
    this.yaw1 = Math.atan2(-this.dir.x, -this.dir.z);
    this.pitch0 = p.pitch;
    cam.rotation.order = 'YXZ';
    ai.attack = { raise: 0, stab: 0, reach: 0 };
    ai.speed = 0;
    this.paintBlood();
    return new Promise((res) => { this.done = res; });
  }

  paintBlood() {
    const c = this.blood;
    c.width = 960; c.height = 540;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 960, 540);
    // soft dark edges
    const g = x.createRadialGradient(480, 270, 180, 480, 270, 620);
    g.addColorStop(0, 'rgba(40,0,0,0)'); g.addColorStop(1, 'rgba(45,0,0,0.85)');
    x.fillStyle = g; x.fillRect(0, 0, 960, 540);
    // a couple of irregular splashes on the "lens", with runs
    const blob = (cx, cy, r) => {
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.pow(Math.random(), 1.8) * r;
        const rr = r * (0.06 + Math.random() * 0.22) * (1 - d / r * 0.6);
        const shade = 50 + Math.random() * 40;
        x.fillStyle = `rgba(${shade},${Math.random() * 6},${Math.random() * 6},${0.35 + Math.random() * 0.35})`;
        x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, rr * (0.6 + Math.random() * 0.6), Math.random() * 3, 0, 7); x.fill();
      }
      for (let i = 0; i < 3; i++) {
        let px = cx + (Math.random() - 0.5) * r, py = cy, w = 3 + Math.random() * 5;
        x.fillStyle = 'rgba(60,2,2,0.6)';
        for (let k = 0; k < 40 + Math.random() * 60; k++) { x.beginPath(); x.ellipse(px, py, w, w * 1.4, 0, 0, 7); x.fill(); py += 2; px += (Math.random() - 0.5) * 1.2; w *= 0.985; }
      }
    };
    blob(Math.random() < 0.5 ? 90 + Math.random() * 120 : 750 + Math.random() * 120, 80 + Math.random() * 200, 70 + Math.random() * 40);
    blob(200 + Math.random() * 560, 420 + Math.random() * 80, 50 + Math.random() * 30);
    c.style.filter = 'blur(1.2px)';
    c.style.opacity = 0;
  }

  update(dt) {
    if (!this.active) return;
    const g = this.game, ai = g.ai, cam = g.engine.camera, a = g.audio;
    this.t += dt;
    const t = this.t;
    const once = (k, fn) => { if (!this.fired.has(k)) { this.fired.add(k); fn(); } };

    // lunge in
    const lunge = ease(seg(t, 0, 0.28));
    ai.pos.x = this.aiFrom.x + (this.aiTo.x - this.aiFrom.x) * lunge;
    ai.pos.z = this.aiFrom.z + (this.aiTo.z - this.aiFrom.z) * lunge;
    ai.yaw = Math.atan2(-this.dir.x, -this.dir.z);
    const at = ai.attack;
    at.reach = 0.55 * ease(seg(t, 0.1, 0.4)) * (1 - seg(t, 2.2, 2.6));
    at.raise = ease(seg(t, 0.5, 1.05)) * (1 - seg(t, 1.12, 1.2)) + seg(t, 1.5, 1.8) * (1 - seg(t, 1.88, 1.95)) * 0.85;
    at.stab = ease(seg(t, 1.12, 1.22)) * (1 - seg(t, 1.45, 1.7)) + ease(seg(t, 1.9, 1.98)) * (1 - seg(t, 2.4, 2.8));
    once('grab', () => { a.play('grab'); g.player.shake = 0.4; });
    once('draw', () => {});
    if (t > 0.62) once('shing', () => a.play('knife_draw'));
    if (t > 0.7) once('hb', () => a.play('heartbeat', { vol: 1.2 }));
    if (t > 1.2) once('hit1', () => { a.play('stab'); a.play('gasp'); g.engine.hurt(1); g.player.shake = 0.9; this.blood.style.transition = 'opacity .08s'; this.blood.style.opacity = 0.55; });
    if (t > 1.97) once('hit2', () => { a.play('stab', { vol: 0.8 }); g.engine.hurt(1); g.player.shake = 0.7; this.blood.style.opacity = 0.85; });
    if (t > 2.5) once('line', () => g.dialogue.say('capture', {}, { force: true, channel: 'near' }));
    if (t > 2.7) once('hb2', () => a.play('heartbeat', { vol: 0.8 }));
    if (t > 3.6) once('hb3', () => a.play('heartbeat', { vol: 0.5 }));

    // camera: snap to him, jolt on impacts, then fall to the floor looking up
    const turn = ease(seg(t, 0, 0.3));
    let yaw = this.yaw0 + angleTo(this.yaw0, this.yaw1) * turn;
    // aim: his face, then up at the knife as it rises, then back down on the strike
    const aimY = 1.6 + 0.55 * ease(seg(t, 0.5, 1.0)) * (1 - ease(seg(t, 1.1, 1.22))) + 0.35 * seg(t, 1.5, 1.8) * (1 - seg(t, 1.88, 1.97));
    const head = new THREE.Vector3(ai.pos.x, aimY, ai.pos.z);
    const fall = ease(seg(t, 2.3, 3.4));
    const eye = this.eye.clone();
    eye.y = this.eye.y + (0.22 - this.eye.y) * fall;
    eye.x -= this.dir.x * 0.6 * fall; eye.z -= this.dir.z * 0.6 * fall;
    const lookP = Math.atan2(head.y - eye.y, Math.max(0.3, Math.hypot(head.x - eye.x, head.z - eye.z)));
    let pitch = this.pitch0 + (lookP - this.pitch0) * turn;
    const impact = Math.max(0, 1 - Math.abs(t - 1.24) * 8) * 0.35 + Math.max(0, 1 - Math.abs(t - 2.0) * 8) * 0.3;
    pitch -= impact;
    const shake = g.player.shake;
    if (shake > 0) g.player.shake = Math.max(0, shake - dt);
    cam.position.set(eye.x + (Math.random() - 0.5) * shake * 0.06, eye.y + (Math.random() - 0.5) * shake * 0.06, eye.z);
    cam.rotation.set(pitch, yaw + (Math.random() - 0.5) * shake * 0.04, fall * 1.15, 'YXZ');
    g.engine.fx.fade.value = clamp(seg(t, 2.6, 4.2) * 0.85, 0, 1);
    if (t > 4.4) this.finish();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    const g = this.game;
    g.ai.attack = null;
    g.engine.fx.fade.value = 0;
    this.blood.style.transition = 'opacity 1.5s';
    this.blood.style.opacity = 0;
    this.done?.();
  }
}

function angleTo(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
