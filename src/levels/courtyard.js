import * as THREE from 'three';
import { M } from '../world/Props.js';
import { surfaceMaterial, canvasTexture } from '../world/Textures.js';

// CHAPTER 2 — THE REVELATION
// Out of the house into floodlit concrete. He speaks. The Lock Yard gate opens only when the
// four plates are stepped on in the order painted on a wall you can only see via camera 2.
const ORDER = ['△', '✕', '○', '□'];

export default function makeCourtyard() {
  return {
    id: 'courtyard', chapter: 2, cell: 2, wallHeight: 12,
    ambience: 'outdoor', tension: 0.25, surface: 'gravel', wall: 'concrete', speakers: true,
    env: { bg: 0x0b0e16, fog: [0x10131b, 0.022], ambient: [0x55607a, 0.35], hemi: [0x5a6a90, 0x1a1510, 0.35], moon: [0x8090b8, 0.55], sky: true, moonDisc: true, skyTop: 0x04060c, skyBottom: 0x1c2030 },
    wallHeightAt(x, z) {
      if (z <= 2) return 7;
      if (x >= 17 && x <= 21 && z >= 9 && z <= 13) return 3.2;
      return 12;
    },
    debris: 0.15,
    map: [
      '########################',
      '########################',
      '########################',
      '#......................#',
      '#......................#',
      '#......................#',
      '#......................#',
      '#......................#',
      '#......................#',
      '#................#####.#',
      '#................#...#.#',
      '#................g...#.#',
      '#................#...#.#',
      '#................#####.#',
      '#......................#',
      '#......................#',
      '###########Q############',
      '###########.############',
      '###########...##########',
      '###########.############',
      '###########.############',
      '###########.############',
      '###########.############',
      '###########.############',
      '###########.############',
      '########################',
    ],
    legend: {
      g: { t: 'door', id: 'd_guard', kind: 'metal' },
      Q: { t: 'door', id: 'g_lock', kind: 'gate', locked: true, interactive: true, noClose: true, aiCanOpen: false, sign: 'LOCK YARD 1', lockedMsg: 'Bars as thick as my wrist. No handle, no lock. It opens from somewhere else.', gateH: 5 },
    },
    zones: [
      { name: 'House', rect: [0, 0, 23, 2], wall: 'brick' },
      { name: 'Courtyard', rect: [1, 3, 22, 15], floor: 'gravel', wall: 'concrete', surface: 'gravel' },
      { name: 'Guardhouse', rect: [18, 10, 20, 12], floor: 'concrete_floor', wall: 'concrete', surface: 'concrete', ceil: 'concrete_floor', ceilH: 3.2, lights: [{ at: [19, 11], color: 0xd8f0ff, intensity: 3.5, dist: 7, y: 2.9, flicker: 2.2 }] },
      { name: 'Lock Yard', rect: [11, 17, 13, 24], floor: 'concrete_floor', wall: 'concrete', surface: 'concrete', lights: [{ at: [12, 18], color: 0xffe2b0, intensity: 4, dist: 8, y: 3 }] },
    ],
    lights: [
      { at: [3, 5], y: 8.6, color: 0xf2f0ff, intensity: 0, dist: 34, decay: 1, tag: 'flood', fixture: false },
      { at: [20, 5], y: 8.6, color: 0xf2f0ff, intensity: 0, dist: 34, decay: 1, tag: 'flood', fixture: false },
      { at: [3, 14], y: 8.6, color: 0xf2f0ff, intensity: 0, dist: 34, decay: 1, tag: 'flood', fixture: false },
      { at: [20, 14], y: 8.6, color: 0xf2f0ff, intensity: 0, dist: 34, decay: 1, tag: 'flood', fixture: false },
      { at: [12, 4], y: 2.6, color: 0xffc070, intensity: 3, dist: 7, fixture: false },
    ],
    entities: [
      { t: 'prop', model: 'floodlight', at: [3, 5], rot: 150, id: 'fl1' },
      { t: 'prop', model: 'floodlight', at: [20, 5], rot: -150, id: 'fl2' },
      { t: 'prop', model: 'floodlight', at: [3, 14], rot: 30, id: 'fl3' },
      { t: 'prop', model: 'floodlight', at: [20, 14], rot: -30, id: 'fl4' },
      { t: 'prop', model: 'speaker_pole', at: [7, 7], rot: 20 },
      { t: 'prop', model: 'speaker_pole', at: [15, 4], rot: -20 },
      { t: 'prop', model: 'tree_dead', at: [4, 8] },
      { t: 'prop', model: 'tree_dead', at: [18, 7] },
      { t: 'prop', model: 'tree_dead', at: [6, 12] },
      { t: 'prop', model: 'tree_dead', at: [14, 9] },
      { t: 'prop', model: 'barrel', at: [2, 11] },
      { t: 'prop', model: 'crate', at: [2, 12], rot: 20 },
      { t: 'prop', model: 'crate', at: [21, 3], rot: -10 },
      { t: 'item', id: 'i_bat_yard', item: 'battery', at: [2, 12], y: 0.82 },
      { t: 'hide', id: 'h_truck', model: 'pickup_truck', at: [5, 5], rot: 75, kind: 'under', label: 'truck' },
      { t: 'hide', id: 'h_dumpster', model: 'dumpster', at: [21, 7], rot: -90, kind: 'closet', label: 'dumpster' },
      { t: 'prop', model: 'tire_pile', at: [9, 6] }, { t: 'prop', model: 'tire_pile', at: [16, 13], off: [0.5, 0] },
      { t: 'prop', model: 'bench', at: [11, 4], rot: 180 }, { t: 'prop', model: 'fence', at: [14, 6], rot: 90 }, { t: 'prop', model: 'fence', at: [14, 7], rot: 90 },
      { t: 'prop', model: 'barrel', at: [10, 10], off: [0.4, 0] }, { t: 'prop', model: 'barrel', at: [10, 10], off: [-0.3, 0.5] }, { t: 'prop', model: 'crate', at: [3, 10], rot: 40 },
      { t: 'prop', model: 'debris', at: [7, 4], solid: false }, { t: 'prop', model: 'debris', at: [13, 11], solid: false }, { t: 'prop', model: 'debris', at: [18, 5], solid: false },
      { t: 'staffdoor', id: 'sd_yard', at: [1, 10], wall: 'W' },
      { t: 'camera', id: 'cam_yard', name: 'CAM 1  YARD', at: [9, 9], pole: true, y: 4.2, yaw: 0, sweep: 80, speed: 0.25, range: 16, pitch: 22 },
      { t: 'camera', id: 'cam_gate', name: 'CAM 3  GATE', at: [15, 15], wall: 'S', yaw: 200, sweep: 30, range: 13 },
      { t: 'camera', id: 'cam_mural', name: 'CAM 2  LOCK YARD WALL', at: [12, 18], wall: 'N', yaw: 90, sweep: 0, pitch: 6, range: 6, feedOnly: true },
      { t: 'sign', at: [13, 18], wall: 'E', text: ORDER.join('   '), size: [1.8, 0.9], y: 1.6, bg: '#3a3026', fg: '#e8dcc0', font: 'bold 110px Georgia' },
      { t: 'sign', at: [13, 18], wall: 'E', text: 'ORDER', size: [0.8, 0.3], y: 2.4, bg: '#3a3026', fg: '#b8a888', font: 'bold 60px Georgia' },
      { t: 'note', id: 'n_annexsign', doc: 'd_annex_sign', model: 'wall_note', at: [16, 10], wall: 'E', label: 'Read the sign' },
      // guardhouse
      { t: 'monitor', id: 'm_guard', at: [19, 10], against: 'N', cams: ['cam_mural', 'cam_yard', 'cam_gate'], label: 'Watch the guard monitors', onUse: 'watchedGuard' },
      { t: 'hide', id: 'h_guardlocker', model: 'locker', at: [20, 11], against: 'E', label: 'locker' },
      { t: 'container', id: 'c_guardlog', model: 'filing', at: [20, 12], against: 'S', label: 'filing cabinet', doc: 'e_visitor_log' },
      { t: 'prop', model: 'desk', at: [18, 12], against: 'S' },
      { t: 'note', id: 'n_platememo', doc: 'd_plate_memo', at: [18, 12], off: [0, 0.45], y: 0.78, label: 'Read the memo' },
      // plates
      { t: 'plate', id: 'pl_circle', symbol: '○', at: [8, 14] },
      { t: 'plate', id: 'pl_square', symbol: '□', at: [10, 13] },
      { t: 'plate', id: 'pl_tri', symbol: '△', at: [13, 13] },
      { t: 'plate', id: 'pl_cross', symbol: '✕', at: [15, 14] },
    ],
    patrol: [[4, 6], [12, 6], [20, 8], [4, 13], [11, 14], [16, 12]],
    spawns: { start: { at: [12, 3], off: [0, 0.2], face: 'S' } },
    triggers: [
      { id: 'cp_yard', rect: [1, 8, 22, 15], checkpoint: 'cp_yard' },
      { id: 'leave', rect: [11, 23, 11, 24], onEnter: (L, g) => L.def.script.leave(L, g) },
      { id: 'lockyard_in', rect: [11, 17, 13, 18], onEnter: (L, g) => g.ui.thought('The painted wall. The order was right here.') },
    ],
    script: {
      progress: 0,
      alerts: 0,
      onLoad(L, g, { fresh }) {
        this.buildHouseFacade(L);
        this.setFlood(L, !!(L.state.vars.floodOn || L.state.vars.revealed));
        if (L.state.solved.includes('lockgate')) { L.get('g_lock').unlock(true); L.get('g_lock').setOpen(true, true); }
        if (fresh && !L.state.vars.revealed) this.reveal(L, g);
        else {
          if (!g.session.objective) g.setObjective('Get through the Lock Yard gate at the south end.');
          this.startHunt(L, g);
        }
      },
      buildHouseFacade(L) {
        const S = L.S;
        // roof + lit windows on the north block so it reads as the house you escaped
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.2, 24 * S, 3, 1), surfaceMaterial('wood_dark', { bump: 0.4 }));
        roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI;
        roof.position.set(12 * S, 7 + 1.8, 1.5 * S);
        roof.scale.set(1, 1, 0.75);
        L.root.add(roof);
        const winTex = canvasTexture(64, 96, (c, w, h) => { c.fillStyle = '#ffcf7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a0a'; c.fillRect(w / 2 - 2, 0, 4, h); c.fillRect(0, h / 2 - 2, w, 4); });
        for (const [x, y, lit] of [[4, 1.4, true], [8, 1.4, false], [16, 1.4, true], [20, 1.4, false], [6, 4.3, false], [12, 4.3, true], [18, 4.3, false]]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), lit ? new THREE.MeshStandardMaterial({ map: winTex, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.9 }) : M(0x0a0a0c, 0.3));
          m.position.set(x * S + 1, y + 0.75, 3 * S + 0.01);
          L.root.add(m);
        }
        // the open front door
        const d = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffb050, emissiveIntensity: 0.6 }));
        d.position.set(12.5 * S, 1.15, 3 * S + 0.01);
        L.root.add(d);
      },
      setFlood(L, on) {
        L.setLightsByTag('flood', on);
        for (const id of ['fl1', 'fl2', 'fl3', 'fl4']) {
          L.get(id)?.obj.traverse((o) => { if (o.userData.lens) o.material = M(0x333333, 0.2, 0, 0xfff2cc, on ? 4 : 0); });
        }
        if (on) for (const l of L.lights) if (l.userData.tag === 'flood') { l.intensity = 30; l.userData.base = 30; }
      },
      async reveal(L, g) {
        L.state.vars.revealed = true;
        g.player.locked = true;
        g.setObjective('');
        const alive = () => g.level === L;
        await wait(1400);
        g.ui.thought('I\'m out. I\'m actually out.');
        await wait(2200);
        const ids = ['fl1', 'fl2', 'fl3', 'fl4'];
        const floods = L.lights.filter((x) => x.userData.tag === 'flood');
        const lightOne = (i, on) => {
          const e = L.get(ids[i]);
          floods[i].intensity = on ? 30 : 0; floods[i].userData.base = 30;
          e.obj.traverse((o) => { if (o.userData.lens) o.material = M(0x333333, 0.2, 0, 0xfff2cc, on ? 4 : 0); });
          if (on) g.audio.play('floodlight', { pos: { x: e.obj.position.x, y: 8, z: e.obj.position.z }, ref: 6 });
        };
        // he is standing in the yard, waiting
        const spot = L.center(12, 6);
        g.ai.spawn(spot.x, spot.z, 'idle', { time: 9999, grace: 9999 });
        g.ai.yaw = Math.atan2(g.player.pos.x - spot.x, g.player.pos.z - spot.z);
        for (let i = 0; i < 3; i++) { if (!alive()) return; lightOne(i, true); await wait(1100); }
        if (!alive()) return;
        lightOne(3, true);
        g.player.lookTarget = { x: spot.x, y: 1.85, z: spot.z };
        g.audio.play('stinger');
        await wait(1800);
        if (!alive()) return;
        g.ai.attack = { raise: 0, stab: 0, reach: 0 };
        await g.voice.say('I knew you were smart enough to find a way out.', { who: 'voss', channel: 'near' });
        if (!alive()) return;
        for (let k = 0; k < 20; k++) { g.ai.attack.raise = k / 20 * 0.35; await wait(25); }
        await g.voice.say('Now it\'s time for you to suffer.', { who: 'voss', channel: 'near' });
        if (!alive()) return;
        await wait(500);
        // blackout
        g.audio.play('clunk', { vol: 2 });
        for (let i = 0; i < 4; i++) lightOne(i, false);
        L.ambientLight.intensity = 0.02;
        g.engine.fx.fade.value = 0.6;
        g.audio.play('static', { dur: 1.2 });
        await wait(1600);
        if (!alive()) return;
        g.ai.attack = null;
        g.ai.despawn();
        L.ambientLight.intensity = L.def.env.ambient[1];
        g.engine.fx.fade.value = 0;
        for (let i = 0; i < 4; i++) { lightOne(i, true); await wait(180); }
        g.player.lookTarget = null;
        L.state.vars.floodOn = true;
        await wait(700);
        g.ui.thought('He\'s gone. Where did he go?');
        g.player.locked = false;
        g.setObjective('Get through the Lock Yard gate at the south end.');
        await wait(2500);
        if (!alive()) return;
        g.dialogue.sequence('ch2_after');
        g.ui.hint('He\'s out here with you now. Stay out of his sight, crouch to stay quiet, and hide if he gets close.', 10);
        await wait(5000);
        if (!alive()) return;
        this.startHunt(L, g);
        if (g.mode === 'playing') g.checkpoint('cp_reveal', { x: g.player.pos.x, z: g.player.pos.z, yaw: g.player.yaw }, true);
      },
      startHunt(L, g) {
        L.state.vars.hunting = true;
        if (g.ai.active) return;
        const p = g.player.pos;
        let best = null, bd = -1;
        for (const q of L.def.patrol) { const c = L.center(q[0], q[1]); const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > bd) { bd = d; best = c; } }
        g.ai.spawn(best.x, best.z, 'patrol', { grace: 6 });
      },
      update(L, dt) {},
      onCameraAlert(L, g, cam, pos) {
        if (!g.ai.active && L.state.vars.revealed) this.sendHim(L, g, pos);
      },
      sendHim(L, g, pos) {
        const sp = L.get('sd_yard').spawn;
        g.audio.play('door_open', { pos: { x: sp.x, y: 1, z: sp.z }, vol: 1.3 });
        g.ai.spawn(sp.x, sp.z, 'investigate', { at: pos, loud: true, run: true, grace: 2.5 });
        g.voice.say('There you are.', { who: 'voss' });
      },
      leave(L, g) {
        g.levels.goto('maze');
      },
      actions: {
        watchedGuard(L, g) {
          if (!g.flag('seen_feeds')) { g.setFlag('seen_feeds'); g.ui.hint('<kbd>A</kbd>/<kbd>D</kbd> switch cameras · <kbd>E</kbd> step away. He can still find you while you watch.', 8); }
        },
        onPlate(L, g, plate) {
          if (L.state.solved.includes('lockgate')) return;
          const want = ORDER[this.progress];
          if (plate.symbol === want) {
            this.progress++;
            g.audio.play('beep', { pos: plate.obj.position, vol: 2 });
            if (this.progress === ORDER.length) {
              L.state.solved.push('lockgate');
              const gate = L.get('g_lock');
              gate.unlock(true);
              setTimeout(() => gate.setOpen(true), 600);
              g.audio.play('chime');
              g.dialogue.say('plate_right', {}, { force: true, delay: 1.5 });
              g.setObjective('The gate is open. Go through.');
            }
          } else {
            this.progress = 0;
            g.audio.play('buzzer', { pos: plate.obj.position, vol: 2 });
            g.emitNoise(plate.obj.position.x, plate.obj.position.z, 16, 'buzzer');
            g.dialogue.say('plate_wrong', {}, { chance: 0.7 });
            this.wrong = (this.wrong || 0) + 1;
            if (this.wrong === 1) g.ui.thought('A buzzer. Wrong order. There has to be a clue somewhere.');
            if (this.wrong >= 3 && !g.ai.active) this.sendHim(L, g, { x: plate.obj.position.x, z: plate.obj.position.z });
          }
        },
      },
    },
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
