import * as THREE from 'three';
import { clamp, damp, angleDiff } from '../core/util.js';

const STAND_EYE = 1.6, CROUCH_EYE = 0.78, STAND_H = 1.75, CROUCH_H = 0.9;
const RADIUS = 0.28;

export class Player {
  constructor(game) {
    this.game = game;
    this.pos = { x: 0, z: 0 };
    this.vel = { x: 0, z: 0 };
    this.yaw = 0; this.pitch = 0;
    this.eye = STAND_EYE;
    this.crouching = false;
    this.crouchToggled = false;
    this.stamina = 1;
    this.exhausted = false;
    this.speedNow = 0;
    this.stepAcc = 0;
    this.bob = 0;
    this.hidden = null;
    this.locked = false;
    this.flashOn = false;
    this.shake = 0;
    this.lookTarget = null;

    const cam = game.engine.camera;
    cam.rotation.order = 'YXZ';
    this.flash = new THREE.SpotLight(0xfff0d0, 0, 24, 0.48, 0.5, 1.5);
    this.flash.position.set(0.18, -0.12, 0.05);
    this.flash.target.position.set(0, -0.2, -5);
    this.flash.castShadow = true;
    this.flash.shadow.bias = -0.0008;
    this.flash.shadow.camera.near = 0.2;
    cam.add(this.flash, this.flash.target);
    // tiny ambient fill so the player is never in total black
    this.fill = new THREE.PointLight(0x8090a8, 0.35, 4.5, 2);
    cam.add(this.fill);
    game.bus.on('quality', (q) => { this.flash.castShadow = q.shadows; this.flash.shadow.mapSize.set(q.shadowSize, q.shadowSize); if (this.flash.shadow.map) { this.flash.shadow.map.dispose(); this.flash.shadow.map = null; } });
  }

  get session() { return this.game.session; }
  get battery() { return this.session.battery; }
  set battery(v) { this.session.battery = clamp(v, 0, 100); }

  spawn(x, z, yaw = 0) {
    this.pos.x = x; this.pos.z = z;
    this.yaw = yaw; this.pitch = 0;
    this.vel.x = this.vel.z = 0;
    this.hidden = null;
    this.crouching = false; this.crouchToggled = false;
    this.eye = STAND_EYE;
    this.game.ui.setHideOverlay(null);
    this.applyCamera(0);
  }

  toggleFlashlight(force) {
    if (!this.game.inventory.has('flashlight')) { this.game.ui.thought('I don\'t have a light.'); return; }
    const on = force ?? !this.flashOn;
    if (on && this.battery <= 0) { this.game.ui.thought('The batteries are dead.'); this.game.audio.play('beep', { vol: 0.3 }); return; }
    this.flashOn = on;
    this.game.audio.play('beep', { vol: 0.25 });
    this.game.ui.setFlash(on);
  }

  enterHide(e) {
    if (this.hidden) return;
    this.hidden = e;
    this.yaw = e.viewPos.yaw; this.pitch = 0;
    this.hideYaw = e.viewPos.yaw;
    this.game.audio.play(e.kind === 'under' ? 'search' : 'door_open', { vol: 0.5, pos: { x: e.viewPos.x, y: 1, z: e.viewPos.z } });
    this.game.emitNoise(e.viewPos.x, e.viewPos.z, 2, 'hide');
    this.game.ui.setHideOverlay(e.kind === 'under' ? 'under' : e.kind === 'locker' ? 'locker' : 'closet');
    this.game.director.recordHide(e);
    this.game.bus.emit('hide', e);
    if (this.flashOn) this.toggleFlashlight(false);
  }

  exitHide() {
    const e = this.hidden;
    if (!e) return;
    this.hidden = null;
    this.pos.x = e.exitPos.x; this.pos.z = e.exitPos.z;
    this.game.level.collide(this.pos, RADIUS, STAND_H);
    this.game.audio.play(e.kind === 'under' ? 'search' : 'door_close', { vol: 0.35, pos: { x: this.pos.x, y: 1, z: this.pos.z } });
    this.game.emitNoise(this.pos.x, this.pos.z, 2.5, 'hide');
    this.game.ui.setHideOverlay(null);
    this.crouching = e.kind === 'under';
    this.eye = this.crouching ? CROUCH_EYE : STAND_EYE;
  }

  scald(x, z) {
    // pushed out of a steam burst, loud
    const dx = this.pos.x - x || 0.01, dz = this.pos.z - z || 0.01;
    const d = Math.hypot(dx, dz);
    this.vel.x += (dx / d) * 9; this.vel.z += (dz / d) * 9;
    this.shake = 0.6;
    this.game.ui.flashDamage();
    this.game.emitNoise(this.pos.x, this.pos.z, 10, 'scald');
    this.game.ui.thought('Hot—!');
  }

  update(dt) {
    const g = this.game, inp = g.input, s = g.settings.data;
    const level = g.level;
    // ---- look ----
    if (!this.locked) {
      const sens = 0.0022 * s.sensitivity;
      this.yaw -= inp.mouseDX * sens;
      this.pitch -= inp.mouseDY * sens * (s.invertY ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.45, 1.45);
    }
    if (this.lookTarget) {
      const lt = this.lookTarget;
      const want = Math.atan2(-(lt.x - this.pos.x), -(lt.z - this.pos.z));
      this.yaw += angleDiff(this.yaw, want) * Math.min(1, dt * 2.5);
      const dy = (lt.y ?? 1.6) - this.eye, dist = Math.hypot(lt.x - this.pos.x, lt.z - this.pos.z);
      this.pitch = damp(this.pitch, Math.atan2(dy, dist), 2.5, dt);
    }

    // ---- hidden ----
    if (this.hidden) {
      const lim = this.hidden.kind === 'under' ? 0.9 : 0.6;
      const d = angleDiff(this.hideYaw, this.yaw);
      if (Math.abs(d) > lim) this.yaw = this.hideYaw + Math.sign(d) * lim;
      this.pitch = clamp(this.pitch, -0.35, 0.3);
      this.speedNow = 0;
      this.applyCamera(dt);
      this.updateFlash(dt);
      return;
    }

    // ---- crouch ----
    const crouchKey = inp.anyDown('ControlLeft', 'ControlRight') || (!s.crouchToggle && inp.down('KeyC'));
    if (s.crouchToggle && inp.hit('KeyC')) this.crouchToggled = !this.crouchToggled;
    let wantCrouch = crouchKey || this.crouchToggled;
    if (!wantCrouch && this.crouching && level.lowCeilingAt(this.pos.x, this.pos.z, RADIUS + 0.02)) wantCrouch = true;
    this.crouching = wantCrouch;

    // ---- move ----
    let fx = 0, fz = 0;
    if (!this.locked) {
      if (inp.down('KeyW') || inp.down('ArrowUp')) fz -= 1;
      if (inp.down('KeyS') || inp.down('ArrowDown')) fz += 1;
      if (inp.down('KeyA') || inp.down('ArrowLeft')) fx -= 1;
      if (inp.down('KeyD') || inp.down('ArrowRight')) fx += 1;
    }
    const len = Math.hypot(fx, fz);
    if (len > 0) { fx /= len; fz /= len; }
    const wantsSprint = inp.anyDown('ShiftLeft', 'ShiftRight') && fz < 0 && !this.crouching && !this.exhausted;
    const sprinting = wantsSprint && len > 0 && this.stamina > 0;
    const speed = this.crouching ? 1.15 : sprinting ? 4.3 : 2.25;
    if (sprinting) { this.stamina -= dt / 5.5; if (this.stamina <= 0) { this.stamina = 0; this.exhausted = true; g.audio.play('breath', { vol: 1.4 }); } }
    else { this.stamina = Math.min(1, this.stamina + dt / (len > 0 ? 9 : 6)); if (this.exhausted && this.stamina > 0.35) this.exhausted = false; }
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = fx * cos + fz * sin, wz = -fx * sin + fz * cos;
    const accel = len > 0 ? 12 : 10;
    this.vel.x = damp(this.vel.x, wx * speed, accel, dt);
    this.vel.z = damp(this.vel.z, wz * speed, accel, dt);
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    level.collide(this.pos, RADIUS, this.crouching ? CROUCH_H : STAND_H);
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.speedNow = moved / Math.max(dt, 1e-4);

    // ---- footsteps / noise ----
    const stride = this.crouching ? 0.55 : sprinting ? 1.05 : 0.78;
    this.stepAcc += moved;
    this.bob += moved * (Math.PI / stride);
    if (this.stepAcc >= stride) {
      this.stepAcc = 0;
      const zone = level.zoneAt(this.pos.x, this.pos.z);
      const surf = zone.surface || level.def.surface || 'concrete';
      const loudSurf = { metal: 1.3, gravel: 1.2, tile: 1.15, wood: 1.1, carpet: 0.7, mud: 0.9 }[surf] || 1;
      const vol = this.crouching ? 0.25 : sprinting ? 1.0 : 0.55;
      g.audio.footstep(surf, vol, {});
      const base = this.crouching ? 1.2 : sprinting ? 13 : 5;
      g.emitNoise(this.pos.x, this.pos.z, base * loudSurf * g.difficulty.noise, sprinting ? 'run' : this.crouching ? 'sneak' : 'step');
      g.director.onStep(this.pos.x, this.pos.z, sprinting);
    }

    this.applyCamera(dt);
    this.updateFlash(dt);
    g.ui.setStamina(this.stamina, sprinting || this.stamina < 1);
  }

  applyCamera(dt) {
    const cam = this.game.engine.camera;
    let x = this.pos.x, z = this.pos.z, y;
    if (this.hidden) {
      x = this.hidden.viewPos.x; z = this.hidden.viewPos.z; y = this.hidden.viewPos.y;
      this.eye = y;
    } else {
      const target = this.crouching ? CROUCH_EYE : STAND_EYE;
      this.eye = damp(this.eye, target, 10, dt || 1);
      y = this.eye;
      if (this.game.settings.data.headBob) {
        const amp = Math.min(1, this.speedNow / 4) * 0.045;
        y += Math.sin(this.bob) * amp;
        x += Math.cos(this.bob * 0.5) * amp * 0.5 * Math.cos(this.yaw);
      }
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      x += (Math.random() - 0.5) * this.shake * 0.08; y += (Math.random() - 0.5) * this.shake * 0.08;
    }
    cam.position.set(x, y, z);
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  updateFlash(dt) {
    const g = this.game;
    if (this.flashOn) {
      this.battery = this.battery - dt * (100 / 330) * g.difficulty.battery;
      let k = 1;
      if (this.battery < 15) k = Math.random() < 0.08 ? 0.1 : 0.6 + this.battery / 40;
      if (this.battery <= 0) { this.flashOn = false; g.ui.setFlash(false); g.ui.thought('The light dies.'); }
      this.flash.intensity = 26 * k;
    } else {
      this.flash.intensity = 0;
    }
    g.ui.setBattery(this.battery, g.inventory.has('flashlight'));
  }

  get height() { return this.crouching ? CROUCH_H : STAND_H; }
}
