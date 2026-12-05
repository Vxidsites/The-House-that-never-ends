import * as THREE from 'three';
import { angleDiff, clamp } from '../core/util.js';

// Security cameras: sweeping, detection, glitches, disabling/repair, backups and live feeds.
const $view = () => document.getElementById('view');

export class Surveillance {
  constructor(game) {
    this.game = game;
    this.cams = [];
    this.monitoring = false;
    this.turnT = 60 + Math.random() * 40;
    this.feed = null;
    this.feedCam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.05, 200);
    this.feedCam.layers.enable(2);
    this.v = new THREE.Vector3(); this.q = new THREE.Quaternion();
    addEventListener('resize', () => { this.feedCam.aspect = innerWidth / innerHeight; this.feedCam.updateProjectionMatrix(); });
  }

  reset() { this.cams = []; this.monitoring = false; this.closeFeeds(true); }

  register(cam, level) {
    cam.level = level;
    cam.alertCool = 0;
    if (cam.disabled) this.applyDisabledLook(cam);
    this.cams.push(cam);
  }

  get(id) { return this.cams.find((c) => c.id === id); }

  applyDisabledLook(cam) {
    cam.led.material.color.setHex(0x220000);
    cam.head.rotation.x = 0.9;
  }

  disable(cam) {
    const g = this.game;
    cam.disabled = true;
    cam.meter = 0;
    if (!cam.level.state.disabled.includes(cam.id)) cam.level.state.disabled.push(cam.id);
    this.applyDisabledLook(cam);
    g.audio.play('spark', { pos: cam.obj.position });
    g.emitNoise(cam.obj.position.x, cam.obj.position.z, 5, 'camera');
    g.director.recordCamDisabled(cam);
  }

  repair(cam) {
    cam.disabled = false;
    const st = cam.level.state.disabled;
    const i = st.indexOf(cam.id);
    if (i >= 0) st.splice(i, 1);
    cam.led.material.color.setHex(0xff2020);
    cam.head.rotation.x = (cam.spec.pitch ?? 18) * Math.PI / 180;
    cam.speed *= 1.25; // upgraded
    this.game.audio.play('servo', { pos: cam.obj.position });
  }

  activateBackup() {
    const b = this.cams.find((c) => c.backup && !c.active);
    if (!b) return null;
    b.active = true;
    b.obj.visible = true;
    b.level.state.vars['act_' + b.id] = true;
    this.game.audio.play('servo', { pos: b.obj.position });
    return b;
  }

  setAllPower(on) {
    this.powerOff = !on;
    for (const c of this.cams) c.led.material.color.setHex(on && !c.disabled ? 0xff2020 : 0x220000);
  }

  update(dt) {
    const g = this.game, p = g.player;
    const L = g.level;
    this.turnT -= dt;
    const eye = new THREE.Vector3(p.pos.x, p.eye, p.pos.z);
    for (const c of this.cams) {
      if (!c.active || c.disabled || this.powerOff) continue;
      c.alertCool -= dt;
      // glitches: brief blind periods (a chance for the player)
      if (c.glitch > 0) {
        c.glitch -= dt;
        c.led.visible = Math.random() < 0.3;
        c.obj.rotation.y += (Math.random() - 0.5) * 0.05;
        if (c.glitch <= 0) c.led.visible = true;
        continue;
      } else if (Math.random() < dt * 0.012) { c.glitch = 3 + Math.random() * 4; g.audio.play('static', { dur: 0.3, vol: 0.4 }); }

      // look toward player (creepy) or sweep
      let targetYaw;
      if (c.lookAt > 0) {
        c.lookAt -= dt;
        targetYaw = Math.atan2(p.pos.x - c.obj.position.x, p.pos.z - c.obj.position.z);
      } else {
        targetYaw = c.baseYaw + Math.sin(L.time * c.speed + c.phase) * c.sweep;
      }
      c.obj.rotation.y += angleDiff(c.obj.rotation.y, targetYaw) * Math.min(1, dt * (c.lookAt > 0 ? 3 : 1.5));

      // detection
      if (c.feedOnly) continue;
      if (p.hidden) { c.meter = Math.max(0, c.meter - dt * 0.6); continue; }
      const cp = c.obj.position;
      const dx = p.pos.x - cp.x, dz = p.pos.z - cp.z;
      const dist = Math.hypot(dx, dz);
      let seen = false;
      if (dist < c.range) {
        const ang = Math.abs(angleDiff(c.obj.rotation.y, Math.atan2(dx, dz)));
        if (ang < c.fov / 2 && L.los(cp.x - Math.sin(c.obj.rotation.y) * 0.0, cp.z, p.pos.x, p.pos.z)) {
          const zone = L.zoneAt(p.pos.x, p.pos.z);
          let f = p.speedNow > 0.4 ? 1 : 0.35;
          if (p.crouching) f *= 0.7;
          if (zone.dark && !p.flashOn) f *= 0.5;
          if (p.flashOn) f *= 1.3;
          f *= clamp(1.3 - dist / c.range, 0.3, 1);
          f *= g.difficulty.cams * (this.monitoring ? 2 : 1);
          c.meter += f * dt * 0.9;
          seen = true;
        }
      }
      if (!seen) c.meter = Math.max(0, c.meter - dt * 0.35);
      c.led.material.color.setHex(c.meter > 0.15 ? (Math.sin(L.time * 20) > 0 ? 0xff6060 : 0x400000) : 0xff2020);
      if (c.meter >= 1 && c.alertCool <= 0) {
        c.meter = 0.4;
        c.alertCool = 14;
        this.alert(c, { x: p.pos.x, z: p.pos.z });
      }
    }
    if (this.turnT <= 0) {
      this.turnT = 70 + Math.random() * 70;
      const near = this.cams.filter((c) => c.active && !c.disabled && !this.powerOff && Math.hypot(c.obj.position.x - p.pos.x, c.obj.position.z - p.pos.z) < 14 && L.los(c.obj.position.x, c.obj.position.z, p.pos.x, p.pos.z));
      if (near.length && !p.hidden) {
        const c = near[(Math.random() * near.length) | 0];
        c.lookAt = 4;
        g.audio.play('servo', { pos: c.obj.position, vol: 1.4 });
      }
    }
    if (this.feed) this.updateFeed(dt);
  }

  alert(cam, pos) {
    const g = this.game;
    g.audio.play('buzzer', { pos: cam.obj.position, vol: 0.6 });
    g.director.record('camSpotted', cam);
    g.dialogue.say('cam_spotted', { cam: cam.name.replace(/\D+/g, '') || cam.name }, { chance: 0.85 });
    if (g.ai.active) g.ai.alertedByCamera(cam, pos);
    g.level.def.script?.onCameraAlert?.(g.level, g, cam, pos);
  }

  // ---------------- feeds ----------------
  openFeeds(ids, station) {
    const g = this.game;
    const list = ids.map((id) => this.get(id)).filter(Boolean);
    if (!list.length) { g.ui.thought('Static. Nothing but static.'); return; }
    this.feed = { list, i: 0, station, t: 0 };
    g.setMode('feed');
    g.ui.showHUD(false);
    g.ui.showFeed(true);
    g.director.record('watchedFeeds');
    this.updateFeed(0);
  }

  closeFeeds(silent) {
    if (!this.feed) return;
    this.feed = null;
    const g = this.game;
    g.engine.activeCamera = g.engine.camera;
    g.ui.showFeed(false);
    $view().style.opacity = 1;
    if (!silent) g.setMode('playing');
  }

  updateFeed(dt) {
    const g = this.game, f = this.feed;
    f.t += dt;
    if (g.input.hit('KeyA') || g.input.hit('ArrowLeft')) { f.i = (f.i + f.list.length - 1) % f.list.length; g.audio.play('static', { dur: 0.2 }); }
    if (g.input.hit('KeyD') || g.input.hit('ArrowRight')) { f.i = (f.i + 1) % f.list.length; g.audio.play('static', { dur: 0.2 }); }
    if (g.input.hit('KeyE') || g.input.hit('Escape')) { this.closeFeeds(); return; }
    const c = f.list[f.i];
    const off = !c.active || c.disabled || this.powerOff;
    g.ui.setFeedInfo(c.name + (c.glitch > 0 ? '  — SIGNAL UNSTABLE' : ''), off);
    if (off) { g.engine.activeCamera = g.engine.camera; return; }
    c.head.updateMatrixWorld(true);
    c.head.getWorldPosition(this.v);
    c.head.getWorldQuaternion(this.q);
    this.feedCam.position.copy(this.v).add(new THREE.Vector3(0, -0.05, 0.42).applyQuaternion(this.q));
    this.feedCam.quaternion.copy(this.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
    g.engine.activeCamera = this.feedCam;
  }
}
