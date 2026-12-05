import { carveMap } from './carve.js';

// CHAPTER 4 — THE UNDERGROUND FACILITY
// Halden Annex, sealed in 1994. Get past the checkpoint, read the load chart, juggle the
// breaker board (max three live circuits) to open the lab and power the elevator. Optional:
// the archive tape (via a vent in Storage) and Mara in cell 12 — release her, or leave her.
const W = 36, H = 29;
const northCells = [7, 9, 11, 13, 15, 17];
const MAP = carveMap(W, H, {
  rooms: [
    [1, 1, 3, 3], [1, 5, 3, 9],
    [5, 1, 34, 1], [5, 1, 5, 27], [34, 1, 34, 27], [5, 14, 34, 14], [5, 27, 34, 27],
    [7, 3, 13, 7], [7, 9, 13, 12], [15, 3, 21, 12], [23, 3, 27, 7], [23, 9, 27, 12], [29, 3, 32, 12],
    [7, 20, 19, 21], ...northCells.map((x) => [x, 16, x, 18]), ...northCells.map((x) => [x, 23, x, 25]),
    [21, 16, 25, 25], [27, 16, 32, 21], [27, 23, 32, 25],
  ],
  marks: [
    [2, 4, 'a'], [4, 7, 'C'], [6, 5, 'o'], [6, 11, 'p'], [18, 2, 'm'], [25, 2, 's'], [25, 13, 'n'], [33, 8, 'b'], [6, 20, 'k'],
    ...northCells.map((x, i) => [x, 19, 'NOPQRS'[i]]), ...northCells.map((x, i) => [x, 22, 'TUVWXM'[i]]),
    [23, 15, 't'], [30, 15, 'L'], [26, 24, '='],
  ],
});

const CIRCUITS = [
  ['A', 'Corridor lights'], ['B', 'Lab (primary)'], ['C', 'Lab (secondary)'], ['D', 'Elevator'], ['E', 'Cell locks'], ['F', 'Cameras'],
];

const cellDoor = (n, locked = true) => ({ t: 'door', id: 'cell_' + n, kind: 'cell', locked, lockedMsg: `Cell ${n}. Locked. A scratched name on the door I can't read.`, width: 0.9 });

export default function makeFacility() {
  return {
    id: 'facility', chapter: 4, cell: 2, wallHeight: 3.1,
    ambience: 'facility', tension: 0.3, surface: 'concrete', wall: 'metal_panel', ceil: 'concrete_floor', aiTorch: true,
    env: { bg: 0x030405, fog: [0x050607, 0.05], ambient: [0x4a5560, 0.3] },
    map: MAP,
    legend: {
      a: { t: 'door', id: 'd_shaft', kind: 'metal' },
      C: { t: 'door', id: 'd_check', kind: 'metal', locked: true, key: 'card_maint', lockedMsg: 'SECURITY — LEVEL 1. The reader blinks red.', onUnlock: 'checkpointOpen', aiCanOpen: false },
      o: { t: 'door', id: 'd_offA' }, p: { t: 'door', id: 'd_offB' }, m: { t: 'door', id: 'd_med', kind: 'metal' }, s: { t: 'door', id: 'd_sec', kind: 'metal' },
      n: { t: 'door', id: 'd_maint' }, b: { t: 'door', id: 'd_brk', kind: 'metal' }, k: { t: 'door', id: 'd_cells', kind: 'metal', noise: 6 }, t: { t: 'door', id: 'd_store' },
      L: { t: 'door', id: 'd_lab', kind: 'metal', locked: true, requiresFlag: 'lab_power', flagMsg: 'LABORATORY. The door motor is dead. Both lab circuits must be live.', onOpen: 'labOpen', aiCanOpen: false },
      N: cellDoor(1, false), O: cellDoor(2), P: cellDoor(3, false), Q: cellDoor(4), R: cellDoor(5, false), S: cellDoor(6),
      T: cellDoor(7, false), U: cellDoor(8), V: cellDoor(9), W: cellDoor(10, false), X: cellDoor(11),
      M: { t: 'door', id: 'cell_12', kind: 'cell', locked: true, aiCanOpen: false, width: 0.9, lockedMsg: 'Cell 12. Locked tight. Someone on the other side is very quiet.' },
    },
    zones: [
      { name: 'Shaft', rect: [1, 1, 3, 3], floor: 'concrete_floor', wall: 'concrete', dark: true, lights: [{ at: [2, 2], color: 0x9ab0c0, intensity: 1.3, dist: 5, flicker: 2 }] },
      { name: 'Checkpoint', rect: [1, 5, 3, 9], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [2, 7], color: 0xd0e8ff, intensity: 2.6, dist: 6 }] },
      { name: 'Corridor', rect: [5, 1, 34, 1], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [12, 1], color: 0xc8f0d8, intensity: 2.6, dist: 9, tag: 'A' }, { at: [26, 1], color: 0xc8f0d8, intensity: 2.6, dist: 9, tag: 'A', flicker: 2.4 }] },
      { name: 'Corridor', rect: [5, 2, 5, 27], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [5, 10], color: 0xc8f0d8, intensity: 2.6, dist: 9, tag: 'A' }] },
      { name: 'Corridor', rect: [34, 2, 34, 27], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [34, 20], color: 0xc8f0d8, intensity: 2.6, dist: 9, tag: 'A' }] },
      { name: 'Corridor', rect: [6, 14, 33, 14], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [20, 14], color: 0xc8f0d8, intensity: 2.6, dist: 10, tag: 'A' }] },
      { name: 'Corridor', rect: [6, 27, 33, 27], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [20, 27], color: 0xc8f0d8, intensity: 2.6, dist: 10, tag: 'A', flicker: 1.6 }] },
      { name: 'Office', rect: [7, 3, 13, 7], floor: 'carpet', wall: 'plaster', surface: 'carpet', lights: [{ at: [10, 5], color: 0xfff0d0, intensity: 2.4, dist: 8 }] },
      { name: 'Records office', rect: [7, 9, 13, 12], floor: 'carpet', wall: 'plaster', surface: 'carpet', dark: true },
      { name: 'Medical', rect: [15, 3, 21, 12], floor: 'tile_lab', wall: 'tile_white', surface: 'tile', lights: [{ at: [18, 7], color: 0xe0f0ff, intensity: 3, dist: 10, flicker: 3.3 }] },
      { name: 'Security', rect: [23, 3, 27, 7], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [25, 5], color: 0x9ad0ff, intensity: 2, dist: 7 }] },
      { name: 'Maintenance', rect: [23, 9, 27, 12], floor: 'concrete_floor', wall: 'metal_panel', lights: [{ at: [25, 10], color: 0xffe0a0, intensity: 2.2, dist: 7 }] },
      { name: 'Breaker room', rect: [29, 3, 32, 12], floor: 'grate', wall: 'metal_panel', surface: 'metal', dark: true, lights: [{ at: [31, 6], color: 0xff5030, intensity: 1.4, dist: 7 }] },
      { name: 'Cell block', rect: [7, 16, 19, 25], floor: 'concrete_floor', wall: 'concrete', dark: true, lights: [{ at: [13, 20], color: 0xd0e0d0, intensity: 2, dist: 9, flicker: 1.2 }] },
      { name: 'Storage', rect: [21, 16, 25, 25], floor: 'concrete_floor', wall: 'concrete', dark: true },
      { name: 'Laboratory', rect: [27, 16, 32, 21], floor: 'tile_lab', wall: 'tile_white', surface: 'tile', lights: [{ at: [29, 18], color: 0xf0f8ff, intensity: 0, dist: 10, tag: 'lab' }] },
      { name: 'Archive', rect: [27, 23, 32, 25], floor: 'wood_floor', wall: 'wallpaper_green', surface: 'wood', dark: true, lights: [{ at: [28, 24], y: 1.4, color: 0xffb060, intensity: 1.4, dist: 5, fixture: false }] },
    ],
    entities: [
      // shaft & checkpoint
      { t: 'prop', model: 'pipes', at: [1, 2], rot: 90, solid: false },
      { t: 'item', id: 'i_bat_shaft', item: 'battery', at: [3, 3] },
      { t: 'hide', id: 'h_check_locker', model: 'locker', at: [1, 8], against: 'W', label: 'locker' },
      { t: 'prop', model: 'desk', at: [2, 5], against: 'N' },
      { t: 'note', id: 'n_checkpoint', doc: 'd_annex_sign', at: [2, 5], off: [0.3, -0.5], y: 0.78, label: 'Read the old sign-in sheet' },
      // offices
      { t: 'prop', model: 'desk', at: [9, 3], against: 'N' },
      { t: 'note', id: 'n_email', doc: 'd_email', model: 'console', at: [12, 3], against: 'N', label: 'Read the terminal' },
      { t: 'hide', id: 'h_offA', model: 'table', at: [10, 6], rot: 0, label: 'desk' },
      { t: 'prop', model: 'filing', at: [7, 7], against: 'W' },
      { t: 'prop', model: 'bookshelf', at: [13, 5], against: 'E', examine: 'Binders labelled SESSION 1 to SESSION 400. Every one is empty.', examineLabel: 'Look at the binders' },
      { t: 'container', id: 'c_offB', model: 'filing', at: [13, 9], against: 'E', label: 'records cabinet', doc: 'd_archive_index' },
      { t: 'hide', id: 'h_offB', model: 'table', at: [9, 11], rot: 90, label: 'desk' },
      { t: 'container', id: 'c_offB2', model: 'dresser', at: [7, 12], against: 'W', label: 'drawers', contains: ['battery'] },
      // medical
      { t: 'prop', model: 'gurney', at: [17, 5], rot: 90 },
      { t: 'prop', model: 'gurney', at: [17, 9], rot: 90 },
      { t: 'container', id: 'c_med7', model: 'filing', at: [21, 4], against: 'E', label: 'patient files', doc: 'd_med7' },
      { t: 'container', id: 'c_med12', model: 'filing', at: [21, 11], against: 'E', label: 'patient files', doc: 'd_med12' },
      { t: 'hide', id: 'h_med_locker', model: 'locker', at: [15, 12], against: 'W', label: 'locker' },
      { t: 'prop', model: 'sink', at: [15, 3], against: 'W' },
      { t: 'item', id: 'i_bat_med', item: 'battery', at: [17, 9], y: 0.95 },
      // security control
      { t: 'monitor', id: 'm_sec', at: [25, 3], against: 'N', cams: ['cam_f1', 'cam_f2', 'cam_f3', 'cam_f4', 'cam_f5', 'cam_f6', 'cam_f7'], label: 'Watch the security monitors' },
      { t: 'prop', model: 'chair', at: [25, 4], rot: 180 },
      { t: 'hide', id: 'h_sec', model: 'locker', at: [23, 7], against: 'W', label: 'locker' },
      // maintenance office
      { t: 'note', id: 'n_breaker', doc: 'd_breaker_chart', model: 'wall_note', at: [27, 10], wall: 'E', label: 'Read the load chart', onRead: 'readChart' },
      { t: 'hide', id: 'h_maint', model: 'table', at: [24, 11], rot: 0, label: 'workbench' },
      { t: 'prop', model: 'shelf', at: [25, 9], against: 'N' },
      { t: 'item', id: 'i_bat_maint', item: 'battery', at: [25, 9], off: [0.2, -0.55], y: 0.78 },
      // breaker room
      { t: 'panel', id: 'p_breaker', model: 'breaker_panel', at: [32, 5], against: 'E', label: 'Use the breaker board', action: 'breaker' },
      { t: 'prop', model: 'generator', at: [30, 10] },
      { t: 'hide', id: 'h_brk', model: 'locker', at: [29, 3], against: 'W', label: 'locker' },
      // cell block
      { t: 'prop', model: 'cot', at: [7, 17], rot: 0 }, { t: 'prop', model: 'cot', at: [11, 17], rot: 0 },
      { t: 'hide', id: 'h_cell5', model: 'cot', at: [15, 17], rot: 0, kind: 'under', label: 'cot' },
      { t: 'hide', id: 'h_cell7', model: 'cot', at: [7, 24], rot: 0, kind: 'under', label: 'cot' },
      { t: 'prop', model: 'cot', at: [13, 24], rot: 0 },
      { t: 'note', id: 'n_cell_drawing', doc: 'd_drawing', at: [7, 18], off: [0.3, 0.3], label: 'A drawing on the floor' },
      { t: 'intercom', id: 'ic_mara', at: [16, 21], wall: 'S', action: 'intercom', label: 'Press the intercom (cell 12)' },
      { t: 'panel', id: 'p_release', model: 'console', at: [19, 20], against: 'E', rot: -90, label: 'Cell block console', action: 'releaseConsole' },
      { t: 'prop', model: 'cot', at: [17, 24], rot: 0 },
      // storage + vent to archive
      { t: 'prop', model: 'shelf', at: [21, 17], against: 'W' }, { t: 'prop', model: 'shelf', at: [25, 17], against: 'E' },
      { t: 'prop', model: 'crate', at: [22, 22] }, { t: 'prop', model: 'crate', at: [24, 20], rot: 15 }, { t: 'prop', model: 'boxes', at: [25, 23], against: 'E', off: [0, -0.6] },
      { t: 'hide', id: 'h_store', model: 'wardrobe', at: [21, 25], against: 'W', label: 'cabinet' },
      { t: 'item', id: 'i_bat_store', item: 'battery', at: [21, 17], off: [0.55, 0], y: 0.78 },
      // archive
      { t: 'prop', model: 'filing', at: [29, 23], against: 'N' }, { t: 'prop', model: 'filing', at: [30, 23], against: 'N' }, { t: 'prop', model: 'filing', at: [31, 23], against: 'N' },
      { t: 'prop', model: 'desk', at: [28, 25], against: 'S' },
      { t: 'prop', model: 'lamp', at: [28, 24], off: [0, 0] },
      { t: 'recorder', id: 'r_tape', doc: 'e_tape', at: [28, 25], off: [0.2, 0.2], y: 0.78, onPlay: 'gotTape' },
      { t: 'prop', model: 'chair', at: [32, 25], rot: -90 },
      // laboratory
      { t: 'prop', model: 'chair', at: [30, 18], rot: 0, scale: 1.3 },
      { t: 'prop', model: 'monitor_station', at: [30, 16], against: 'N' },
      { t: 'prop', model: 'gurney', at: [28, 20], rot: 0 },
      { t: 'container', id: 'c_report', model: 'filing', at: [32, 21], against: 'E', label: 'locked files', doc: 'e_report' },
      { t: 'prop', model: 'desk', at: [32, 18], against: 'E', rot: -90 },
      { t: 'item', id: 'i_dircard', item: 'card_director', at: [32, 18], off: [0.45, 0], y: 0.78, onTake: 'gotDirector' },
      { t: 'hide', id: 'h_lab', model: 'locker', at: [27, 16], against: 'W', label: 'locker' },
      // elevator
      { t: 'exit', id: 'x_elevator', model: 'elevator', at: [32, 27], against: 'S', label: 'Call the elevator', action: 'elevator' },
      // cameras
      { t: 'camera', id: 'cam_f1', name: 'F1 — NORTH HALL', at: [6, 1], wall: 'N', yaw: 90, sweep: 18, range: 17 },
      { t: 'camera', id: 'cam_f2', name: 'F2 — MID HALL', at: [33, 14], wall: 'N', yaw: -90, sweep: 18, range: 17 },
      { t: 'camera', id: 'cam_f3', name: 'F3 — SOUTH HALL', at: [6, 27], wall: 'S', yaw: 90, sweep: 18, range: 17 },
      { t: 'camera', id: 'cam_f4', name: 'F4 — MEDICAL', at: [21, 3], wall: 'N', yaw: 225, sweep: 30, range: 11 },
      { t: 'camera', id: 'cam_f5', name: 'F5 — CELL BLOCK', at: [19, 21], wall: 'E', sweep: 15, range: 14 },
      { t: 'camera', id: 'cam_f6', name: 'F6 — LABORATORY', at: [32, 16], wall: 'N', yaw: 220, sweep: 25, range: 10 },
      { t: 'camera', id: 'cam_f7', name: 'F7 — ELEVATOR', at: [34, 26], wall: 'E', yaw: 225, sweep: 25, range: 13, backup: true },
      { t: 'staffdoor', id: 'sd_f1', at: [34, 21], wall: 'E' },
      { t: 'staffdoor', id: 'sd_f2', at: [5, 25], wall: 'W' },
      { t: 'silhouette', at: [17, 24], sitting: true, flag: 'mara_freed' },
    ],
    patrol: [[12, 1], [26, 1], [5, 8], [5, 20], [34, 8], [34, 23], [12, 14], [24, 14], [12, 27], [26, 27], [10, 5], [18, 7], [25, 10], [13, 20], [23, 20], [30, 7]],
    monitorPoint: { at: [25, 5], face: [25, 3] },
    spawns: { start: { at: [2, 2], face: 'S' } },
    triggers: [
      { id: 'cp_in', rect: [5, 2, 5, 12], checkpoint: 'cp_fac_in', onEnter: (L, g) => L.def.script.wake(L, g) },
      { id: 'cp_mid', rect: [6, 14, 33, 14], checkpoint: 'cp_fac_mid' },
      { id: 'cp_cells', rect: [7, 20, 19, 21], checkpoint: 'cp_fac_cells', onEnter: (L, g) => { if (!g.flag('cells_seen')) { g.setFlag('cells_seen'); g.ui.thought('Cells. Twelve of them. One of the doors at the end has a light on above it.'); } } },
      { id: 'vent', rect: [26, 24, 26, 24], once: false, onEnter: (L, g) => g.director.record('shortcut', 'archive_vent') },
      { id: 'archive', rect: [27, 23, 32, 25], onEnter: (L, g) => g.ui.thought('Someone sat here. Recently. The lamp is still warm.') },
    ],
    script: {
      onLoad(L, g, { fresh }) {
        L.state.vars.brk ||= { A: true, B: false, C: false, D: false, E: false, F: true };
        this.applyPower(L, g, true);
        if (fresh) {
          g.setObjective('Get past the security checkpoint.');
          setTimeout(() => g.dialogue.sequence('facility_enter'), 2000);
          setTimeout(() => g.ui.thought('A ladder down into concrete. The air tastes of dust and old electricity.'), 800);
        }
        if (L.state.vars.awake) {
          const sp = L.get('sd_f1').spawn;
          const p = g.player.pos;
          const alt = L.get('sd_f2').spawn;
          const far = Math.hypot(sp.x - p.x, sp.z - p.z) > Math.hypot(alt.x - p.x, alt.z - p.z) ? sp : alt;
          g.ai.spawn(far.x, far.z, 'patrol', { grace: 6 });
        }
      },
      wake(L, g) {
        if (L.state.vars.awake) return;
        L.state.vars.awake = true;
        g.setObjective('Find a way deeper. The facility has an elevator — somewhere.');
        setTimeout(() => {
          if (g.level !== L || g.ai.active) return;
          const sp = L.get('sd_f1').spawn;
          g.audio.play('door_open', { pos: { x: sp.x, y: 1, z: sp.z }, vol: 1.3 });
          g.ai.spawn(sp.x, sp.z, 'patrol', { grace: 6 });
        }, 9000);
      },
      count(L) { return Object.values(L.state.vars.brk).filter(Boolean).length; },
      applyPower(L, g, silent) {
        const b = L.state.vars.brk;
        L.setLightsByTag('A', b.A);
        for (const z of L.def.zones) if (z.name === 'Corridor') z.dark = !b.A;
        g.surveillance.setAllPower(b.F);
        const lab = b.B && b.C;
        if (lab && !g.flag('lab_power')) { g.setFlag('lab_power'); if (!silent) g.ui.thought('Somewhere down the hall, a heavy motor hums awake.'); }
        if (!lab && g.flag('lab_power')) g.session.flags.lab_power = false;
        L.setLightsByTag('lab', lab || L.state.opened.includes('d_lab'));
        if (lab || L.state.opened.includes('d_lab')) for (const l of L.lights) if (l.userData.tag === 'lab') { l.userData.base = 18; l.intensity = 18; }
        g.session.flags.elev_power = b.D;
        g.session.flags.cell_power = b.E;
      },
      actions: {
        checkpointOpen(L, g) { g.ui.thought('The maintenance card works. Of course it does. He left it for me.'); },
        readChart(L, g) { if (!g.flag('lab_power')) g.setObjective('Find the breaker board. Power both lab circuits (B and C) — but never more than three at once.'); },
        breaker(L, g) {
          const b = L.state.vars.brk;
          const status = () => `${this.count(L)} of 3 circuits live.`;
          g.ui.openBreaker(() => CIRCUITS.map(([k, label]) => ({ key: k, label, on: b[k] })), (k) => {
            b[k] = !b[k];
            g.audio.play('clunk', { pos: L.get('p_breaker').obj.position, vol: 0.7 });
            if (this.count(L) > 3) {
              for (const key in b) b[key] = false;
              g.audio.play('spark', { pos: L.get('p_breaker').obj.position, vol: 2 });
              g.audio.play('clunk', { vol: 2 });
              g.emitNoise(L.get('p_breaker').obj.position.x, L.get('p_breaker').obj.position.z, 30, 'breaker', true);
              g.dialogue.say('breaker_trip', {}, { force: true, delay: 1 });
              this.applyPower(L, g);
              g.ui.flashDamage();
              return 'BANG. The main tripped. Everything is dead. Start again — three at most.';
            }
            if (k === 'A' && !b.A) g.dialogue.say('lights_off', {}, { chance: 0.6, delay: 1.5 });
            if (k === 'F' && !b.F) g.dialogue.say('cams_off', {}, { force: true, delay: 1.5 });
            this.applyPower(L, g);
            return status() + (b.B && b.C ? ' Lab door: powered.' : '') + (b.D ? ' Elevator: powered.' : '') + (b.E ? ' Cell locks: powered.' : '');
          }, status());
        },
        labOpen(L, g) {
          g.dialogue.say('lab_open', {}, { force: true, delay: 0.5 });
          g.setObjective('Search the laboratory.');
          L.setLightsByTag('lab', true);
          for (const l of L.lights) if (l.userData.tag === 'lab') { l.userData.base = 18; l.intensity = 18; }
        },
        gotDirector(L, g) {
          g.ui.thought('E. VOSS — DIRECTOR. His father\'s card. Expired 1994. The elevator will take it.');
          g.setObjective('Power the elevator (circuit D) and take it down.');
        },
        gotTape(L, g) {
          if (!g.inventory.has('tape_401')) setTimeout(() => { g.inventory.add('tape_401'); g.ui.thought('I\'m taking this. Someone has to hear it.'); }, 9000);
        },
        intercom(L, g) {
          if (g.flag('mara_freed')) { g.ui.thought('Silence. She\'s gone. I hope she\'s at the shaft.'); return; }
          if (g.flag('mara_talked')) {
            g.voice.say('Are you going to open it? The console by the door. It needs power to the cell locks — E.', { who: 'mara', channel: 'radio' });
            return;
          }
          g.setFlag('mara_talked');
          g.audio.play('static', { dur: 0.4 });
          g.voice.sayLines([
            { text: 'Hello? …Is someone there? You\'re not him. He doesn\'t breathe like that.', who: 'mara', channel: 'radio' },
            { text: 'I\'m Mara. I left you the notes. I didn\'t think anyone would actually read them.', who: 'mara', channel: 'radio' },
            { text: 'The console by the door can open my cell, but only if the cell locks have power. Circuit E.', who: 'mara', channel: 'radio' },
            { text: 'If you let me out, he\'ll know. Alarms, everything. But I know where the shaft hatch is. I can hold it for you.', who: 'mara', channel: 'radio' },
            { text: '…Or go. I\'d understand. Really.', who: 'mara', channel: 'radio' },
          ]).then(() => g.readDoc('d_mara_intercom', true));
        },
        releaseConsole(L, g) {
          if (g.flag('mara_freed')) { g.ui.thought('Cell 12 stands open.'); return; }
          if (!L.state.vars.brk.E) { g.audio.play('error'); g.ui.thought('CELL LOCKS — NO POWER. The board must be feeding circuit E.'); return; }
          g.ui.openChoice('Cell Block Console', 'CELL 12 — OCCUPIED.<br>Releasing a cell will trigger the facility alarm.', [
            { label: 'Release cell 12', danger: true, action: () => this.releaseMara(L, g) },
            { label: 'Step away', action: () => {} },
          ]);
        },
        elevator(L, g) {
          if (!g.inventory.has('card_director')) { g.audio.play('error'); g.ui.thought('DIRECTOR ACCESS ONLY. The slot is red.'); return; }
          if (!L.state.vars.brk.D) { g.audio.play('error'); g.ui.thought('The call button is dead. No power to the elevator — circuit D.'); return; }
          if (!g.flag('mara_freed')) {
            g.ui.openChoice('Elevator', g.flag('mara_talked') ? 'Mara is still in cell 12.' : 'The doors slide open. There\'s no going back up.', [
              { label: 'Go down', danger: true, action: () => this.goDown(L, g) },
              { label: 'Not yet', action: () => {} },
            ]);
            return;
          }
          this.goDown(L, g);
        },
      },
      releaseMara(L, g) {
        g.setFlag('mara_freed');
        g.session.decisions.mara = 'freed';
        const d = L.get('cell_12');
        d.unlock(true); d.setOpen(true);
        g.audio.alarm(true);
        setTimeout(() => g.audio.alarm(false), 7000);
        g.voice.say('Thank you. Thank you. I\'ll be at the shaft, under the core. Go — he\'s coming!', { who: 'mara', channel: 'near' });
        g.dialogue.say('mara_released', {}, { force: true, delay: 4 });
        g.emitNoise(g.player.pos.x, g.player.pos.z, 40, 'alarm', true);
        if (!g.ai.active) { const sp = L.get('sd_f1').spawn; g.ai.spawn(sp.x, sp.z, 'investigate', { at: { ...g.player.pos }, loud: true, run: true, grace: 3 }); }
        g.ui.toast('Decision: you freed Mara.', 'evidence');
      },
      async goDown(L, g) {
        if (!g.flag('mara_freed')) {
          g.session.decisions.mara = g.flag('mara_talked') ? 'left' : 'unknown';
          if (g.flag('mara_talked')) { g.dialogue.say('mara_left', {}, { force: true }); g.ui.toast('Decision: you left Mara behind.', 'evidence'); }
        }
        g.ai.despawn();
        g.player.locked = true;
        g.audio.play('elevator');
        g.dialogue.say('elevator', {}, { force: true, delay: 1.5 });
        await new Promise((r) => setTimeout(r, 4000));
        g.player.locked = false;
        g.levels.goto('core');
      },
    },
  };
}
