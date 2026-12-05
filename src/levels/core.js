import * as THREE from 'three';
import { carveMap } from './carve.js';
import { canvasTexture } from '../world/Textures.js';
import { buildSilhouette } from '../world/Props.js';

// CHAPTER 5 — THE FINAL ESCAPE ("The Core")
// Three ways out: the lit door he offers (B), the chair / console (C, or D with all evidence),
// or the service shaft — three fuses from three rooms plus a crank or Mara's help (A).
// Inserting the second fuse brings him down for the final confrontation.
const MAP = carveMap(30, 27, {
  rooms: [
    [12, 22, 17, 25], [9, 9, 20, 20], [14, 2, 14, 7], [2, 11, 7, 17], [2, 2, 7, 9], [22, 14, 23, 14], [24, 10, 28, 18], [19, 22, 25, 25],
  ],
  marks: [[14, 21, 's'], [14, 8, 'X'], [8, 14, 'w'], [4, 10, 'r'], [21, 14, 'e'], [18, 24, 'q']],
});

export default function makeCore() {
  return {
    id: 'core', chapter: 5, cell: 2, wallHeight: 4,
    ambience: 'core', tension: 0.4, surface: 'metal', wall: 'metal_panel', ceil: 'concrete_floor', aiTorch: true, traps: false,
    env: { bg: 0x020203, fog: [0x040405, 0.045], ambient: [0x40485a, 0.35] },
    map: MAP,
    legend: {
      s: { t: 'door', id: 'd_lobby', kind: 'metal' },
      X: { t: 'door', id: 'd_lit', kind: 'wood', startOpen: true, noClose: true, persist: false },
      w: { t: 'door', id: 'd_pump', kind: 'metal' },
      r: { t: 'door', id: 'd_records' },
      e: { t: 'door', id: 'd_shaft', kind: 'metal' },
      q: { t: 'door', id: 'd_gen', kind: 'metal' },
    },
    zones: [
      { name: 'Lobby', rect: [12, 22, 17, 25], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [14, 23], color: 0xffd8a0, intensity: 2.4, dist: 8 }] },
      { name: 'The Core', rect: [9, 9, 20, 20], floor: 'grate', wall: 'metal_panel', lights: [{ at: [11, 11], y: 3.6, color: 0x9ab8ff, intensity: 3, dist: 12, tag: 'core' }, { at: [18, 11], y: 3.6, color: 0x9ab8ff, intensity: 3, dist: 12, tag: 'core' }, { at: [11, 18], y: 3.6, color: 0x9ab8ff, intensity: 3, dist: 12, tag: 'core' }, { at: [18, 18], y: 3.6, color: 0x9ab8ff, intensity: 3, dist: 12, tag: 'core', flicker: 1.5 }] },
      { name: 'Lit corridor', rect: [14, 2, 14, 7], floor: 'wood_floor', wall: 'wallpaper_child', surface: 'wood', ceil: 'ceiling', lights: [{ at: [14, 3], color: 0xffe6b8, intensity: 9, dist: 12 }, { at: [14, 6], color: 0xffe6b8, intensity: 5, dist: 9 }] },
      { name: 'Pump room', rect: [2, 11, 7, 17], floor: 'grate', wall: 'rust', lights: [{ at: [4, 14], color: 0xff6a3a, intensity: 2.4, dist: 9, flicker: 2 }] },
      { name: 'Records room', rect: [2, 2, 7, 9], floor: 'carpet', wall: 'wallpaper_green', surface: 'carpet', dark: true, lights: [{ at: [5, 5], color: 0xffc080, intensity: 1.6, dist: 7 }] },
      { name: 'Shaft', rect: [22, 10, 28, 18], floor: 'concrete_floor', wall: 'concrete', lights: [{ at: [26, 14], y: 3.6, color: 0xb0c8d8, intensity: 3, dist: 12 }] },
      { name: 'Generator room', rect: [19, 22, 25, 25], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [22, 23], color: 0xffaa40, intensity: 2.2, dist: 8, flicker: 3 }] },
    ],
    entities: [
      // lobby
      { t: 'prop', model: 'elevator', at: [14, 25], against: 'S' },
      { t: 'item', id: 'i_bat_lobby', item: 'battery', at: [17, 22] },
      // core
      { t: 'panel', id: 'p_console', model: 'console', at: [14, 13], rot: 0, solid: true, label: 'Use the core console', action: 'console' },
      { t: 'panel', id: 'p_chair', model: 'chair', at: [15, 11], rot: 180, scale: 1.35, label: 'Sit in the chair', action: 'sit' },
      { t: 'note', id: 'n_stage5', doc: 'd_stage5', model: 'wall_note', at: [12, 9], wall: 'N', label: 'Read the plaque' },
      { t: 'prop', model: 'monitor_station', at: [10, 9], against: 'N' },
      { t: 'prop', model: 'monitor_station', at: [19, 9], against: 'N' },
      { t: 'prop', model: 'pipes', at: [9, 19], rot: 90, solid: false },
      { t: 'staffdoor', id: 'sd_core1', at: [9, 17], wall: 'W' },
      { t: 'staffdoor', id: 'sd_core2', at: [20, 10], wall: 'E' },
      { t: 'camera', id: 'cam_core1', name: 'CORE 1', at: [9, 9], wall: 'N', yaw: 135, sweep: 30, range: 16, y: 3.6 },
      { t: 'camera', id: 'cam_core2', name: 'CORE 2', at: [20, 20], wall: 'S', yaw: -45, sweep: 30, range: 16, y: 3.6 },
      // pump room
      { t: 'prop', model: 'boiler', at: [2, 12], against: 'W' }, { t: 'prop', model: 'generator', at: [5, 16] },
      { t: 'prop', model: 'pipes', at: [7, 11], rot: 90, solid: false },
      { t: 'item', id: 'i_fuse1', item: 'fuse', at: [5, 16], y: 1.22, onTake: 'gotFuse' },
      { t: 'hide', id: 'h_pump', model: 'locker', at: [7, 17], against: 'E', label: 'locker' },
      // records room
      { t: 'container', id: 'c_records', model: 'filing', at: [7, 3], against: 'E', label: 'records cabinet', contains: ['fuse'], onSearch: 'gotFuse' },
      { t: 'note', id: 'n_shaft', doc: 'd_shaft', model: 'wall_note', at: [2, 5], wall: 'W', label: 'Read the notice' },
      { t: 'prop', model: 'bookshelf', at: [3, 2], against: 'N' }, { t: 'prop', model: 'bookshelf', at: [5, 2], against: 'N' },
      { t: 'hide', id: 'h_records', model: 'table', at: [4, 6], rot: 0, label: 'reading table' },
      { t: 'prop', model: 'chair', at: [4, 7], rot: 180 },
      // generator room
      { t: 'prop', model: 'generator', at: [23, 24] },
      { t: 'item', id: 'i_fuse3', item: 'fuse', at: [23, 24], y: 1.22, onTake: 'gotFuse' },
      { t: 'hide', id: 'h_gen', model: 'locker', at: [25, 22], against: 'E', label: 'locker' },
      { t: 'prop', model: 'barrel', at: [20, 25] },
      // shaft room
      { t: 'panel', id: 'p_fusebox', model: 'breaker_panel', at: [28, 12], against: 'E', label: 'Lift fuse panel', action: 'fusebox' },
      { t: 'hatch', id: 'hatch_shaft', at: [26, 15], label: 'Climb the service shaft', action: 'climb' },
      { t: 'prop', model: 'pipes', at: [24, 17], rot: 90, solid: false },
      { t: 'hide', id: 'h_shaft', model: 'locker', at: [24, 10], against: 'W', label: 'locker' },
      { t: 'item', id: 'i_bat_shaft', item: 'battery', at: [27, 18] },
    ],
    patrol: [[14, 15], [10, 10], [19, 19], [4, 14], [4, 5], [25, 14], [22, 23], [14, 23], [10, 19], [19, 10]],
    spawns: { start: { at: [14, 24], face: 'N' } },
    triggers: [
      { id: 'core_in', rect: [9, 9, 20, 20], checkpoint: 'cp_core', onEnter: (L, g) => L.def.script.enterCore(L, g) },
      { id: 'lit_end', rect: [14, 2, 14, 3], onEnter: (L, g) => g.endings.play('B') },
      { id: 'lit_mid', rect: [14, 5, 14, 7], onEnter: (L, g) => g.ui.thought('Warm light. Wallpaper with stars. It smells like… home?') },
      { id: 'shaft_in', rect: [24, 10, 28, 18], checkpoint: 'cp_shaft', onEnter: (L, g) => L.def.script.enterShaft(L, g) },
    ],
    script: {
      onLoad(L, g, { fresh }) {
        L.state.vars.fuses ||= 0;
        this.buildScreens(L);
        if (fresh) {
          g.setObjective('Find a way out.');
          setTimeout(() => g.ui.thought('The elevator doors close behind me. The button panel has no "up".'), 1500);
        }
        if (L.state.vars.confront) this.confront(L, g, true);
        if (g.flag('mara_freed')) {
          const m = buildSilhouette(false);
          m.traverse((o) => { o.layers.set(0); if (o.material) o.material = new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 0.9 }); });
          m.scale.setScalar(0.8);
          const c = L.center(25, 12);
          m.position.set(c.x, 0, c.z);
          L.root.add(m);
          this.mara = m;
        }
      },
      buildScreens(L) {
        // a wall of feeds above the chair: the blue bedroom, over and over
        const tex = canvasTexture(256, 192, (c, w, h) => {
          c.fillStyle = '#16202a'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#5d7088'; c.fillRect(0, h * 0.25, w, h * 0.75);
          c.fillStyle = '#2a2a2a'; c.fillRect(w * 0.1, h * 0.55, w * 0.45, h * 0.25);
          c.fillStyle = '#c8c0b0'; c.fillRect(w * 0.1, h * 0.5, w * 0.45, h * 0.08);
          c.fillStyle = '#0a0a0a'; c.beginPath(); c.arc(w * 0.3, h * 0.42, 9, 0, 7); c.fill(); c.fillRect(w * 0.27, h * 0.45, 18, 30);
          c.fillStyle = '#9fe'; c.font = '14px monospace'; c.fillText('BLUE ROOM — REC', 8, 18);
        });
        const S = L.S;
        this.screens = [];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.8 }));
          m.position.set(11.6 * S + i * 1.75, 2.2 + j * 1.35, 9 * S + 0.03);
          L.root.add(m);
          this.screens.push(m);
        }
      },
      update(L, dt) {
        for (const s of this.screens || []) s.material.emissiveIntensity = 0.6 + Math.random() * 0.25;
        if (this.redPulse) {
          const k = 0.5 + 0.5 * Math.sin(L.time * 3);
          for (const l of L.lights) if (l.userData.tag === 'core') l.intensity = 9 + k * 15;
        }
      },
      enterCore(L, g) {
        if (L.state.vars.coreSeen) return;
        L.state.vars.coreSeen = true;
        g.dialogue.sequence('core_enter');
        g.setObjective('Three ways out. The lit door. The chair. Or the service shaft — east.');
      },
      enterShaft(L, g) {
        if (this.mara && !L.state.vars.maraSpoke) {
          L.state.vars.maraSpoke = true;
          g.voice.sayLines([
            { text: 'You came! I knew you would. Okay — the lift needs three fuses. The panel\'s on the wall.', who: 'mara', channel: 'near' },
            { text: 'I\'ll hold the hatch at the top. Just get the power on.', who: 'mara', channel: 'near' },
          ]);
        } else if (!L.state.vars.shaftSeen) {
          L.state.vars.shaftSeen = true;
          g.ui.thought('A shaft going straight up. A ladder, a lift cage, a fuse panel. This is it.');
        }
        if (L.state.vars.fuses < 3) g.setObjective(`Find three fuses for the lift panel (${L.state.vars.fuses}/3 fitted).`);
      },
      confront(L, g, silent) {
        L.state.vars.confront = true;
        this.redPulse = true;
        L.setLightsByTag('core', true, 0xff2a1a);
        if (!silent) {
          g.dialogue.sequence('final_confront');
          g.audio.play('stinger');
          g.audio.alarm(true);
          setTimeout(() => g.audio.alarm(false), 5000);
        }
        const p = g.player.pos;
        const a = L.get('sd_core1').spawn, b = L.get('sd_core2').spawn;
        const sp = Math.hypot(a.x - p.x, a.z - p.z) > Math.hypot(b.x - p.x, b.z - p.z) ? a : b;
        setTimeout(() => {
          if (g.level !== L || g.ai.active) return;
          g.audio.play('door_open', { pos: { x: sp.x, y: 1, z: sp.z }, vol: 1.5 });
          g.ai.spawn(sp.x, sp.z, silent ? 'patrol' : 'investigate', { at: { ...g.player.pos }, loud: true, run: true, grace: silent ? 6 : 3 });
          g.director.suspicion = 0.8;
        }, silent ? 100 : 3500);
      },
      actions: {
        gotFuse(L, g) {
          const n = g.inventory.count('fuse') + L.state.vars.fuses;
          g.ui.thought(`A fuse. (${n}/3)`);
        },
        fusebox(L, g) {
          const have = g.inventory.count('fuse');
          if (L.state.vars.fuses >= 3) { g.ui.thought('The lift panel hums. Power\'s on.'); return; }
          if (!have) { g.ui.thought(`Three empty fuse sockets. ${L.state.vars.fuses ? `${L.state.vars.fuses} filled. ` : ''}The notice in the records room said where the spares are kept.`); return; }
          g.inventory.remove('fuse', have);
          const before = L.state.vars.fuses;
          L.state.vars.fuses = Math.min(3, before + have);
          g.audio.play('clunk', { pos: L.get('p_fusebox').obj.position });
          if (L.state.vars.fuses >= 3) {
            g.audio.play('elevator');
            g.ui.thought('The lift motor groans to life.');
            g.setObjective(g.flag('has_crank') || g.flag('mara_freed') ? 'Climb the shaft.' : 'Climb the shaft. The hatch at the top will need a crank…');
          } else g.setObjective(`Find three fuses for the lift panel (${L.state.vars.fuses}/3 fitted).`);
          if (before < 2 && L.state.vars.fuses >= 2 && !L.state.vars.confront) this.confront(L, g);
        },
        climb(L, g) {
          if (L.state.vars.fuses < 3) { g.ui.thought(`The lift cage is dead. The panel needs three fuses (${L.state.vars.fuses}/3).`); return; }
          if (!g.inventory.has('shaft_crank') && !g.flag('mara_freed')) { g.ui.thought('I ride the cage up… the hatch at the top is rusted shut. It needs a hand crank. I come back down.'); return; }
          g.endings.play('A');
        },
        console(L, g) {
          g.readDoc('d_broadcast', true);
          const ev = g.session.evidence.length;
          const canBroadcast = ev >= 5 && g.inventory.has('tape_401');
          const opts = [
            { label: 'BEGIN STAGE 5', danger: true, action: () => g.endings.play('C') },
          ];
          if (canBroadcast) opts.unshift({ label: 'LOAD SESSION 401 — BROADCAST ON ALL EMERGENCY BANDS', action: () => g.endings.play('D') });
          opts.push({ label: 'Step away', action: () => {} });
          g.ui.openChoice('Core Console', `EMERGENCY BROADCAST UNIT: DORMANT.<br>EVIDENCE COLLECTED: ${ev}/5${g.inventory.has('tape_401') ? ' · TAPE PRESENT' : ''}.<br><br>STAGE 5 (OBSERVER): READY. CHAIR CALIBRATED FOR SUBJECT 13.${canBroadcast ? '' : '<br><br><span style="color:#777">Not enough to broadcast. Someone outside would need everything — all five pieces, and the tape.</span>'}`, opts);
        },
        sit(L, g) {
          g.ui.openChoice('The chair', 'Leather straps on the arms. The monitors above it show the blue room. A boy-sized dent in the seat.', [
            { label: 'Sit down', danger: true, action: () => g.endings.play('C') },
            { label: 'Step away', action: () => {} },
          ]);
        },
      },
    },
  };
}
