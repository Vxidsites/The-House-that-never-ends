import { mulberry32 } from '../core/util.js';

// CHAPTER 3 — THE MAZE
// A 49×49 grid in four themed sections, generated from a fixed seed (so it can be learned),
// carved with hand-placed plazas, buildings, gates, a crawl-space shortcut and a secret room.
// Walls move: the plaza plate opens the booth; scripted "shifts" rearrange corridors but a
// flood-fill guarantees every objective stays reachable from wherever the player stands.

const N = 49;
const QUADS = { A: [1, 25, 23, 47], B: [1, 1, 23, 23], C: [25, 1, 47, 23], D: [25, 25, 47, 47] };
const NAMES = { A: 'The Yards', B: 'The Orchard', C: 'The Pumping Station', D: 'The Market' };

function generate() {
  const rng = mulberry32(1313);
  const g = Array.from({ length: N }, () => Array(N).fill('#'));
  const protect = new Uint8Array(N * N);
  const P = (x, z) => { protect[z * N + x] = 1; };
  const set = (x, z, c) => { g[z][x] = c; };
  for (let i = 0; i < N; i++) { P(i, 0); P(i, N - 1); P(0, i); P(N - 1, i); P(24, i); P(i, 24); }

  // recursive backtracker per quadrant
  for (const [x0, z0, x1, z1] of Object.values(QUADS)) {
    const stack = [[x0, z0]];
    set(x0, z0, '.');
    while (stack.length) {
      const [x, z] = stack[stack.length - 1];
      const nb = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dz]) => [x + dx, z + dz, dx, dz]).filter(([nx, nz]) => nx >= x0 && nx <= x1 && nz >= z0 && nz <= z1 && g[nz][nx] === '#');
      if (!nb.length) { stack.pop(); continue; }
      const [nx, nz, dx, dz] = nb[Math.floor(rng() * nb.length)];
      set(x + dx / 2, z + dz / 2, '.'); set(nx, nz, '.');
      stack.push([nx, nz]);
    }
    // braid: add loops so the maze is fair and less tree-like
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if ((x + z) % 2 === 0 || g[z][x] !== '#') continue;
      const horiz = x % 2 === 0;
      const a = horiz ? g[z][x - 1] : g[z - 1]?.[x], b = horiz ? g[z][x + 1] : g[z + 1]?.[x];
      if (a === '.' && b === '.' && rng() < 0.11) set(x, z, '.');
    }
  }

  const clear = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, z, '.'); };
  const room = (x0, z0, x1, z1) => {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const edge = x === x0 || x === x1 || z === z0 || z === z1;
      set(x, z, edge ? '#' : '.');
      if (edge) P(x, z);
    }
  };

  // ---- A: The Yards ----
  clear(1, 43, 7, 47);           // start
  clear(9, 33, 15, 39);          // plaza with the plate
  clear(9, 25, 13, 27);          // in front of gate 1
  room(16, 26, 22, 32);          // control booth
  set(19, 33, '.');
  // ---- B: The Orchard ----
  clear(9, 19, 13, 23);          // entry (alarm plates)
  clear(3, 7, 13, 15);           // orchard
  room(15, 3, 21, 9);            // shed
  set(17, 9, 'h'); set(17, 10, '.');
  clear(19, 11, 23, 15);         // floodgate
  room(0, 0, 4, 4);              // hidden nook (outer boundary overlap is fine)
  set(4, 3, '='); set(5, 3, '.');
  for (let i = 0; i <= 4; i++) { P(i, 4); P(4, i); }
  // ---- C: Pumping Station ----
  clear(25, 11, 29, 15);
  clear(29, 13, 41, 13);         // steam corridor
  clear(37, 3, 45, 9);           // pump plaza
  for (let x = 36; x <= 46; x++) { set(x, 2, '#'); P(x, 2); }
  clear(33, 21, 37, 23);
  // ---- D: The Market ----
  clear(31, 25, 39, 29);
  clear(29, 33, 39, 43);
  room(41, 41, 47, 47);          // maintenance building
  set(41, 43, 'k'); set(40, 43, '.');
  room(25, 43, 29, 47);          // secret room
  set(27, 42, '.');

  // gates
  set(11, 24, '1'); set(24, 13, '2'); set(35, 24, '3'); set(24, 41, '4'); set(5, 48, '0');
  set(11, 25, '.'); set(11, 23, '.'); set(23, 13, '.'); set(25, 13, '.'); set(35, 23, '.'); set(35, 25, '.'); set(23, 41, '.'); set(25, 41, '.');

  // movers (dynamic walls) that are part of puzzles
  const puzzleMovers = [[19, 32], [27, 43]];
  for (const [x, z] of puzzleMovers) set(x, z, '.');

  // connectivity repair: every floor cell must be reachable from the start (gates & movers open)
  const passable = (c) => c !== '#';
  const repair = () => {
    for (let guard = 0; guard < 400; guard++) {
      const seen = new Uint8Array(N * N);
      const q = [[5, 46]]; seen[46 * N + 5] = 1;
      while (q.length) {
        const [x, z] = q.pop();
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= N || nz >= N || seen[nz * N + nx] || !passable(g[nz][nx])) continue;
          seen[nz * N + nx] = 1; q.push([nx, nz]);
        }
      }
      let fixed = false;
      for (let z = 1; z < N - 1 && !fixed; z++) for (let x = 1; x < N - 1 && !fixed; x++) {
        if (g[z][x] !== '#' || protect[z * N + x]) continue;
        let r = false, u = false;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c = g[z + dz][x + dx];
          if (!passable(c)) continue;
          if (seen[(z + dz) * N + x + dx]) r = true; else u = true;
        }
        if (r && u) { set(x, z, '.'); fixed = true; }
      }
      if (!fixed) break;
    }
  };
  repair();

  // candidate cells for scripted shifts: corridor joints away from plazas & features
  const excluded = (x, z) =>
    (x >= 0 && x <= 8 && z >= 42) || (x >= 8 && x <= 16 && z >= 32 && z <= 40) || (x >= 8 && x <= 14 && z >= 18 && z <= 28) ||
    (x >= 14 && x <= 23 && z >= 25 && z <= 34) || (x >= 2 && x <= 14 && z >= 6 && z <= 16) || (x <= 6 && z <= 6) || (x >= 14 && x <= 23 && z >= 2 && z <= 16) ||
    (x >= 24 && x <= 30 && z >= 10 && z <= 16) || (z >= 12 && z <= 14 && x <= 42) || (x >= 35 && z <= 10) || (x >= 32 && x <= 38 && z >= 20 && z <= 30) ||
    (x >= 28 && x <= 40 && z >= 32 && z <= 44) || (x >= 40 && z >= 40) || (x <= 30 && z >= 41) || Math.abs(x - 24) <= 1 || Math.abs(z - 24) <= 1;
  const shift = { A: [], B: [], C: [], D: [] };
  for (const [k, [x0, z0, x1, z1]] of Object.entries(QUADS)) {
    const cands = [];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if ((x + z) % 2 === 0 || protect[z * N + x] || excluded(x, z)) continue;
      if (g[z][x] !== '#' && g[z][x] !== '.') continue;
      const horiz = x % 2 === 0;
      const a = horiz ? g[z][x - 1] : g[z - 1][x], b = horiz ? g[z][x + 1] : g[z + 1][x];
      if (a === '#' || b === '#') continue;
      cands.push([x, z, g[z][x] === '#']);
    }
    for (let i = 0; i < 18 && cands.length; i++) {
      const j = Math.floor(rng() * cands.length);
      const [x, z, up] = cands.splice(j, 1)[0];
      shift[k].push([x, z, up]);
      set(x, z, '.');
    }
  }
  return { rows: g.map((r) => r.join('')), shift, puzzleMovers };
}

const GEN = generate();

const section = (x, z) => (x < 24 ? (z < 24 ? 'B' : 'A') : (z < 24 ? 'C' : 'D'));
const ANCHORS = {
  A: [[12, 34], [19, 33], [11, 25], [5, 45]],
  B: [[11, 23], [17, 10], [22, 13], [5, 3], [8, 12]],
  C: [[27, 13], [41, 4], [35, 23]],
  D: [[35, 25], [36, 40], [40, 43], [27, 41]],
};
const PATROL = {
  A: [[12, 36], [5, 44], [19, 35], [11, 26], [3, 31], [21, 45], [15, 41]],
  B: [[8, 12], [11, 21], [18, 11], [21, 13], [3, 19], [19, 1], [5, 5]],
  C: [[27, 13], [41, 6], [35, 22], [31, 3], [45, 17], [29, 21]],
  D: [[35, 27], [34, 38], [40, 43], [29, 31], [45, 33], [27, 41], [33, 46]],
};

// circuit puzzle (5×5). rot = solution rotation; the level scrambles the rest.
const CIRCUIT = [
  ['corner', 0], ['corner', 1], ['straight', 1], ['straight', 1], ['relay', 3, 1],
  ['empty', 0], ['straight', 0], ['straight', 0], ['corner', 2], ['straight', 0],
  ['source', 3, 1], ['tee', 3], ['straight', 1], ['corner', 2], ['corner', 1],
  ['corner', 3], ['straight', 1], ['corner', 0], ['straight', 0], ['straight', 0],
  ['straight', 1], ['corner', 2], ['relay', 1, 1], ['tee', 3], ['relay', 3, 1],
];

export default function makeMaze() {
  const movers = [
    { cells: [[19, 32]], up: true, group: 'booth', mat: 'concrete', height: 3.5 },
    { cells: [[27, 43]], up: true, group: 'secret', mat: 'brick', height: 3.5 },
  ];
  for (const [k, list] of Object.entries(GEN.shift)) for (const [x, z, up] of list) movers.push({ cells: [[x, z]], up, group: 'shift_' + k });

  const stalls = [];
  let n = 1;
  for (const z of [35, 38, 41]) for (const x of [30, 33, 36]) {
    const id = n;
    stalls.push({ t: 'container', id: 'stall_' + id, model: 'stall', at: [x, z], rot: 0, label: `Stall ${id} — till`, contains: id === 9 ? ['card_maint'] : id === 4 || id === 7 ? ['battery'] : [], onSearch: id === 9 ? 'gotCard' : undefined, emptyMsg: 'Rotten wood. An empty till.' });
    stalls.push({ t: 'sign', at: [x, z], off: [0, 0.75], rot: 180, text: String(id), size: [0.6, 0.45], y: 2.2, bg: '#c9b27a', fg: '#1a1410', font: 'bold 140px Georgia' });
    n++;
  }

  return {
    id: 'maze', chapter: 3, cell: 2.5, wallHeight: 6,
    ambience: 'maze', tension: 0.3, surface: 'gravel', wall: 'concrete', aiTorch: true,
    env: { bg: 0x090b10, fog: [0x0e1016, 0.03], ambient: [0x4a5468, 0.42], hemi: [0x56648a, 0x15120e, 0.6], moon: [0x8a96bb, 0.85], sky: true, moonDisc: true, skyTop: 0x03050a, skyBottom: 0x181b26 },
    wallHeightAt(x, z) {
      if (x === 0 || z === 0 || x === N - 1 || z === N - 1) return 10;
      if (x === 24 || z === 24) return 8;
      if ((x >= 16 && x <= 22 && z >= 26 && z <= 32) || (x >= 15 && x <= 21 && z >= 3 && z <= 9) || (x >= 41 && z >= 41) || (x >= 25 && x <= 29 && z >= 43)) return 3.5;
      if (x <= 4 && z <= 4) return 6;
      return 6;
    },
    map: GEN.rows,
    legend: {
      0: { t: 'door', id: 'g_entry', kind: 'gate', locked: true, interactive: true, aiCanOpen: false, sign: 'NO RETURN', lockedMsg: 'Shut behind me. There is no going back.', noClose: true, gateH: 6 },
      1: { t: 'door', id: 'g_1', kind: 'gate', locked: true, interactive: true, aiCanOpen: false, sign: 'YARD GATE', lockedMsg: 'Locked. A cable runs from the gate motor toward the booth.', gateH: 6, puzzleOpen: true },
      2: { t: 'door', id: 'g_2', kind: 'gate', locked: true, interactive: true, aiCanOpen: false, sign: 'FLOODGATE', lockedMsg: 'A floodgate. The valve beside it is missing its wheel.', gateH: 6, puzzleOpen: true },
      3: { t: 'door', id: 'g_3', kind: 'gate', locked: true, interactive: true, aiCanOpen: false, sign: 'MARKET', lockedMsg: 'Dead. No current. The motor is fed from the Pumping Station junction.', gateH: 6, puzzleOpen: true },
      4: { t: 'door', id: 'g_4', kind: 'gate', locked: true, interactive: true, aiCanOpen: false, sign: 'SERVICE', lockedMsg: 'Rusted shut from this side. Through the bars: market stalls, a neon sign.', gateH: 6, puzzleOpen: true },
      h: { t: 'door', id: 'd_shed', kind: 'wood' },
      k: { t: 'door', id: 'd_maint', kind: 'metal', locked: true, key: 'card_maint', lockedMsg: 'MAINTENANCE — LEVEL 1. A card slot glows red.', onUnlock: 'maintOpen' },
    },
    zones: [
      { name: 'The Yards', rect: [1, 25, 23, 47], floor: 'gravel', wall: 'concrete', surface: 'gravel', lights: [{ at: [12, 36], y: 7, color: 0xe8ecff, intensity: 7, dist: 26, decay: 1.2, fixture: false }, { at: [4, 45], y: 5, color: 0xffd9a0, intensity: 3, dist: 12, decay: 1.4, fixture: false }] },
      { name: 'Control booth', rect: [17, 27, 21, 31], floor: 'concrete_floor', wall: 'concrete', surface: 'concrete', ceil: 'concrete_floor', ceilH: 3.5, lights: [{ at: [19, 29], y: 3.2, color: 0xd8f0ff, intensity: 3, dist: 8, flicker: 2 }] },
      { name: 'The Orchard', rect: [1, 1, 23, 23], floor: 'mud', wall: 'vines', surface: 'mud', dark: true, lights: [{ at: [8, 12], y: 2.2, color: 0xffa050, intensity: 2.6, dist: 10, decay: 1.4 }, { at: [11, 21], y: 2.2, color: 0xffa050, intensity: 2.2, dist: 9, decay: 1.4 }, { at: [21, 13], y: 2.4, color: 0xffa050, intensity: 2, dist: 8 }] },
      { name: 'Shed', rect: [16, 4, 20, 8], floor: 'wood_floor', wall: 'wood_dark', surface: 'wood', ceil: 'wood_dark', ceilH: 3.5, lights: [{ at: [18, 6], y: 3.1, color: 0xffb060, intensity: 2.2, dist: 7, flicker: 1.5 }] },
      { name: 'Nook', rect: [1, 1, 3, 3], floor: 'mud', wall: 'vines', surface: 'mud', dark: true },
      { name: 'The Pumping Station', rect: [25, 1, 47, 23], floor: 'grate', wall: 'metal_panel', surface: 'metal', lights: [{ at: [27, 13], y: 4, color: 0xff3a22, intensity: 4, dist: 14, decay: 1.3 }, { at: [41, 6], y: 5, color: 0xff4a2a, intensity: 5, dist: 18, decay: 1.2 }, { at: [35, 13], y: 4, color: 0xff5a2a, intensity: 3, dist: 12, flicker: 2.6 }, { at: [35, 22], y: 4, color: 0xff3a22, intensity: 3, dist: 12 }] },
      { name: 'The Market', rect: [25, 25, 47, 47], floor: 'asphalt', wall: 'brick', surface: 'concrete', lights: [{ at: [35, 27], y: 4, color: 0xffd090, intensity: 3.5, dist: 14, decay: 1.3 }, { at: [33, 37], y: 3.5, color: 0xffc070, intensity: 3.5, dist: 13, decay: 1.3 }, { at: [36, 41], y: 3.5, color: 0xffc070, intensity: 3, dist: 12, decay: 1.3, flicker: 1.8 }] },
      { name: 'Maintenance', rect: [42, 42, 46, 46], floor: 'concrete_floor', wall: 'concrete', surface: 'concrete', ceil: 'concrete_floor', ceilH: 3.5, lights: [{ at: [44, 44], y: 3.2, color: 0xd8f0ff, intensity: 3, dist: 8, flicker: 3 }] },
      { name: 'Hidden room', rect: [26, 44, 28, 46], floor: 'wood_floor', wall: 'wallpaper_child', surface: 'wood', ceil: 'ceiling', ceilH: 3.5, dark: true },
    ],
    movers,
    entities: [
      // landmarks
      { t: 'prop', model: 'water_tower', at: [24, 24], solid: false },
      { t: 'prop', model: 'floodlight', at: [12, 37], rot: 180 },
      { t: 'prop', model: 'tree_dead', at: [8, 11], scale: 2.4 },
      { t: 'prop', model: 'smokestack', at: [44, 4] },
      { t: 'prop', model: 'neon_sign', at: [38, 34], rot: 200 },
      // A — yards
      { t: 'sign', at: [5, 46], rot: 180, text: ['SECTION A', 'THE YARDS'], size: [2, 1], y: 2.4, bg: '#2a2a28' },
      { t: 'camera', id: 'cam_a1', name: 'A1 — PLAZA', at: [10, 34], pole: true, y: 4.5, yaw: 150, sweep: 60, range: 18 },
      { t: 'camera', id: 'cam_a2', name: 'A2 — ENTRY', at: [7, 43], pole: true, y: 4.5, yaw: 220, sweep: 45, range: 15 },
      { t: 'camera', id: 'cam_a3', name: 'A3 — BOOTH', at: [21, 35], pole: true, y: 4.5, yaw: 300, sweep: 40, range: 14 },
      { t: 'plate', id: 'pl_yard', at: [12, 34], symbol: '◉', action: 'plazaPlate' },
      { t: 'lever', id: 'lv_booth', at: [19, 27], against: 'N', label: 'Pull the gate lever', action: 'boothLever' },
      { t: 'monitor', id: 'm_booth', at: [17, 29], against: 'W', rot: 90, cams: ['cam_a1', 'cam_a2', 'cam_a3', 'cam_d2', 'cam_c2'], label: 'Watch the booth monitors' },
      { t: 'hide', id: 'h_booth', model: 'locker', at: [21, 31], against: 'E', label: 'locker' },
      { t: 'item', id: 'i_bat_a', item: 'battery', at: [20, 31], y: 0 },
      { t: 'prop', model: 'crate', at: [3, 44], rot: 12, examine: 'Stencilled on the side: PROPERTY OF HALDEN ANNEX — 1989. Inside: twelve pairs of children\'s wellingtons.', examineLabel: 'Look in the crate' },
      { t: 'hide', id: 'h_a_crate', model: 'table', at: [14, 38], rot: 30, label: 'rusted workbench' },
      { t: 'silhouette', at: [34, 39] },
      // B — orchard
      { t: 'sign', at: [11, 21], rot: 180, text: ['THE PLATES', 'TAKE YOUR WEIGHT'], size: [2, 1], y: 2, bg: '#3a2e20' },
      { t: 'note', id: 'n_weight', doc: 'd_weight', at: [11, 22], off: [0.6, 0], label: 'Read the scratched warning' },
      ...[9, 10, 11, 12, 13].map((x) => ({ t: 'plate', id: 'trap_b' + x, at: [x, 20], trap: true, action: 'alarmPlate' })),
      ...[[5, 9], [11, 14], [6, 15], [12, 8], [3, 12]].map(([x, z]) => ({ t: 'plate', id: `trap_o${x}_${z}`, at: [x, z], trap: true, action: 'alarmPlate' })),
      { t: 'prop', model: 'tree_dead', at: [5, 8] }, { t: 'prop', model: 'tree_dead', at: [11, 9] }, { t: 'prop', model: 'tree_dead', at: [4, 14] },
      { t: 'prop', model: 'tree_dead', at: [12, 12] }, { t: 'prop', model: 'tree_dead', at: [9, 15] }, { t: 'prop', model: 'tree_dead', at: [7, 7] },
      { t: 'camera', id: 'cam_b1', name: 'B1 — ORCHARD', at: [10, 11], pole: true, y: 4.5, yaw: 270, sweep: 70, range: 16 },
      { t: 'container', id: 'c_shedshelf', model: 'shelf', at: [18, 4], against: 'N', label: 'tool shelf', contains: ['valve_wheel'], onSearch: 'gotValve' },
      { t: 'note', id: 'n_shed', doc: 'd_shed', model: 'wall_note', at: [16, 5], wall: 'W', label: 'Read the tag' },
      { t: 'hide', id: 'h_shed', model: 'locker', at: [20, 7], against: 'E', label: 'locker' },
      { t: 'prop', model: 'workbench', at: [16, 7], against: 'W' },
      { t: 'socket', id: 's_floodgate', at: [22, 13], requires: 'valve_wheel', showItem: true, action: 'floodgate', label: 'Valve spindle', msg: 'A square spindle. The wheel that turns it is gone.' },
      { t: 'item', id: 'i_crank', item: 'shaft_crank', at: [2, 2], y: 0, onTake: 'gotCrank' },
      { t: 'note', id: 'n_mara_crank', doc: 'd_mara_crank', at: [1, 2], label: 'Read the note' },
      { t: 'item', id: 'i_bat_nook', item: 'battery', at: [3, 1] },
      { t: 'staffdoor', id: 'sd_b', at: [1, 17], wall: 'W' },
      // C — pumping station
      { t: 'sign', at: [26, 12], rot: 90, text: ['SECTION C', 'PUMPING STATION'], size: [2, 1], y: 2.6, bg: '#2a1a18' },
      { t: 'steam', at: [32, 13], period: 5, dur: 2.2, phase: 0 },
      { t: 'steam', at: [35, 13], period: 5, dur: 2.2, phase: 1.6 },
      { t: 'steam', at: [38, 13], period: 5, dur: 2.2, phase: 3.2 },
      { t: 'panel', id: 'p_junction', model: 'junction_box', at: [41, 3], against: 'N', label: 'Open the junction panel', action: 'circuit', oneShot: true },
      { t: 'prop', model: 'generator', at: [38, 5] },
      { t: 'prop', model: 'pipes', at: [43, 8], rot: 0, solid: false },
      { t: 'prop', model: 'barrel', at: [45, 9] }, { t: 'prop', model: 'barrel', at: [44, 9], off: [0.4, 0.3] },
      { t: 'prop', model: 'crate', at: [38, 8] },
      { t: 'note', id: 'n_pumplog', doc: 'd_pump_log', at: [38, 8], y: 0.82, label: 'Read the log' },
      { t: 'hide', id: 'h_pump_locker', model: 'locker', at: [37, 3], against: 'W', label: 'locker' },
      { t: 'camera', id: 'cam_c1', name: 'C1 — INTAKE', at: [28, 12], pole: true, y: 4, yaw: 90, sweep: 50, range: 15 },
      { t: 'camera', id: 'cam_c2', name: 'C2 — PUMPS', at: [40, 8], pole: true, y: 4.5, yaw: 20, sweep: 70, range: 16 },
      { t: 'camera', id: 'cam_c3', name: 'C3 — MARKET GATE', at: [36, 21], pole: true, y: 4, yaw: 220, sweep: 40, range: 14 },
      { t: 'camera', id: 'cam_c4', name: 'C4 — BACKUP', at: [33, 15], pole: true, y: 4, yaw: 0, sweep: 90, range: 14, backup: true },
      { t: 'staffdoor', id: 'sd_c', at: [47, 7], wall: 'E' },
      // D — market
      { t: 'sign', at: [35, 26], rot: 0, text: ['SECTION D', 'THE MARKET'], size: [2, 1], y: 2.6, bg: '#3a1e18' },
      ...stalls,
      { t: 'hide', id: 'h_mkt1', model: 'table', at: [31, 34], rot: 0, label: 'trestle table' },
      { t: 'hide', id: 'h_mkt2', model: 'locker', at: [39, 39], rot: -90, label: 'locker' },
      { t: 'hide', id: 'h_mkt3', model: 'table', at: [34, 42], rot: 90, label: 'trestle table' },
      { t: 'prop', model: 'crate', at: [38, 36] }, { t: 'prop', model: 'barrel', at: [29, 37] },
      { t: 'camera', id: 'cam_d1', name: 'D1 — MARKET GATE', at: [33, 27], pole: true, y: 4, yaw: 180, sweep: 50, range: 15 },
      { t: 'camera', id: 'cam_d2', name: 'D2 — STALLS', at: [37, 37], pole: true, y: 4.5, yaw: 250, sweep: 60, range: 16 },
      { t: 'staffdoor', id: 'sd_d', at: [47, 29], wall: 'E' },
      { t: 'hatch', id: 'hatch', at: [44, 44], label: 'Open the maintenance hatch', action: 'descend' },
      { t: 'prop', model: 'shelf', at: [46, 42], against: 'E' },
      { t: 'item', id: 'i_bat_maint', item: 'battery', at: [46, 42], off: [1.0, 0], y: 0.78 },
      { t: 'panel', id: 'p_loose', model: 'loose_panel', at: [27, 42], wall: 'S', label: 'Push the loose panel', action: 'secretPanel', oneShot: true },
      { t: 'container', id: 'c_diary', model: 'toychest', at: [26, 46], against: 'S', label: 'small chest', doc: 'e_diary' },
      { t: 'prop', model: 'chair', at: [28, 45], rot: -60 },
      { t: 'prop', model: 'picture', at: [26, 45], wall: 'W', text: '⌂⌂⌂', bg: '#6f84a0', solid: false },
      { t: 'item', id: 'i_bat_secret', item: 'battery', at: [28, 46] },
    ],
    patrol: PATROL.A,
    links: [],
    spawns: { start: { at: [5, 46], face: 'N' } },
    triggers: [
      { id: 'cpA', rect: [9, 33, 15, 39], checkpoint: 'cp_maze_a' },
      { id: 'enterB', rect: [9, 19, 13, 23], checkpoint: 'cp_maze_b', onEnter: (L, g) => { g.ui.chapterCardSmall?.('B'); g.dialogue.say('orchard_enter', {}, { force: true, delay: 1 }); g.setObjective('Find a way across the Orchard. Watch your step.'); } },
      { id: 'crawl', rect: [4, 3, 4, 3], once: false, onEnter: (L, g) => { g.director.record('shortcut', 'orchard_crawl'); if (!g.flag('nook_found')) { g.setFlag('nook_found'); g.ui.thought('A gap under the vines, just big enough to crawl through.'); } } },
      { id: 'enterC', rect: [25, 11, 29, 15], checkpoint: 'cp_maze_c', onEnter: (L, g) => { g.dialogue.say('pump_enter', {}, { force: true, delay: 0.5 }); g.setObjective('Restore power to the Market gate.'); } },
      { id: 'enterD', rect: [31, 25, 39, 29], checkpoint: 'cp_maze_d', onEnter: (L, g) => L.def.script.enterMarket(L, g) },
      { id: 'secretIn', rect: [26, 44, 28, 46], onEnter: (L, g) => g.ui.thought('A child\'s room. Inside the maze. Blue wallpaper, like mine.') },
    ],
    script: {
      shiftT: 120,
      section: 'A',
      onLoad(L, g, { fresh }) {
        this.circuit = CIRCUIT.map(([type, rot, fixed], i) => ({ type, rot: fixed ? rot : (rot + 1 + ((i * 7) % 3)) % 4, fixed: !!fixed }));
        for (const [id, flag] of [['g_1', 'gate1'], ['g_2', 'gate2'], ['g_3', 'gate3'], ['g_4', 'gate4']]) if (L.state.vars[flag]) { const d = L.get(id); d.unlock(true); d.setOpen(true, true); }
        if (fresh) {
          g.setObjective('Find a way out of the Yards.');
          setTimeout(() => g.dialogue.sequence('maze_enter'), 2500);
          setTimeout(() => g.ui.thought('Corridors. Concrete. The tower with the red light — I can use it to keep my bearings.'), 1200);
        }
        if (L.state.vars.hunting) {
          const sec = section(...L.toCell(g.player.pos.x, g.player.pos.z));
          const pts = PATROL[sec];
          const p = g.player.pos;
          const far = pts.map((q) => L.center(q[0], q[1])).sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[0];
          g.ai.spawn(far.x, far.z, 'patrol', { grace: 6 });
        }
      },
      update(L, dt) {
        const g = L.game;
        const [cx, cz] = L.toCell(g.player.pos.x, g.player.pos.z);
        const sec = section(cx, cz);
        if (sec !== this.section) { this.section = sec; L.def.patrol = PATROL[sec]; }
        // per-section fog
        const fog = { A: 0.028, B: 0.05, C: 0.034, D: 0.03 }[sec];
        const col = { A: 0x0e1016, B: 0x12110c, C: 0x1a0c0a, D: 0x120e0c }[sec];
        const f = g.engine.scene.fog;
        if (f) { this._c ||= new THREE_COLOR(); this._c.setHex(col); f.density += (fog - f.density) * Math.min(1, dt * 0.5); f.color.lerp(this._c, Math.min(1, dt * 0.5)); g.engine.scene.background.copy(f.color); }
        // scripted maze shifts
        if (g.mode === 'playing') this.shiftT -= dt;
        if (this.shiftT <= 0 && g.ai.state !== 'chase') { this.shiftT = 100 + Math.random() * 50; this.doShift(L, g, sec); }
      },
      doShift(L, g, sec) {
        const movers = L.entities.filter((e) => e.type === 'mover' && e.group === 'shift_' + sec);
        if (!movers.length) return;
        const [pcx, pcz] = L.toCell(g.player.pos.x, g.player.pos.z);
        const [acx, acz] = L.toCell(g.ai.pos.x, g.ai.pos.z);
        const targets = [[pcx, pcz], ...ANCHORS[sec]];
        let changed = 0;
        const shuffled = movers.sort(() => Math.random() - 0.5);
        for (const m of shuffled) {
          if (changed >= 6) break;
          const [x, z] = m.cell;
          if (Math.abs(x - pcx) + Math.abs(z - pcz) <= 2) continue;
          if (g.ai.active && Math.abs(x - acx) + Math.abs(z - acz) <= 1) continue;
          if (m.up) { m.set(false); changed++; continue; }
          // tentatively raise and keep only if all objectives stay reachable
          m.up = true;
          const ok = L.reachable(pcx, pcz, targets);
          m.up = false;
          if (ok) { m.set(true); changed++; }
        }
        if (changed) { g.dialogue.say('maze_shift', {}, { force: true }); g.ui.thought('The ground shudders. Somewhere, walls are moving.'); }
      },
      enterMarket(L, g) {
        g.setObjective('Find a way down. Something about a maintenance hatch.');
        if (!L.state.vars.gate4) { L.state.vars.gate4 = true; const d = L.get('g_4'); d.unlock(true); setTimeout(() => d.setOpen(true), 1500); }
        if (!g.ai.active) {
          const sp = L.get('sd_d').spawn;
          setTimeout(() => {
            if (g.level !== L) return;
            g.dialogue.say('market_enter', {}, { force: true });
            g.audio.play('door_open', { pos: { x: sp.x, y: 1, z: sp.z }, vol: 1.4 });
            g.ai.spawn(sp.x, sp.z, 'patrol', { grace: 5 });
            L.state.vars.hunting = true;
          }, 3000);
        }
      },
      actions: {
        plazaPlate(L, g) {
          if (L.state.vars.plazaDone) return;
          L.state.vars.plazaDone = true;
          for (const e of L.entities) if (e.type === 'mover' && e.group === 'booth') e.set(false);
          // and something else closes, out of sight
          this.doShift(L, g, 'A');
          g.audio.play('grind', { vol: 1.5 });
          g.ui.thought('Grinding stone. Over by the low building — a wall just sank into the ground.');
          g.setObjective('Get into the control booth.');
        },
        boothLever(L, g) {
          L.state.vars.gate1 = true;
          const d = L.get('g_1'); d.unlock(true); d.setOpen(true);
          g.dialogue.say('yard_lever', {}, { force: true, delay: 1.5 });
          g.setObjective('The yard gate is open. Head north.');
        },
        alarmPlate(L, g, plate) {
          g.audio.alarm(true, plate.obj.position);
          setTimeout(() => g.audio.alarm(false), 4500);
          g.emitNoise(plate.obj.position.x, plate.obj.position.z, 30, 'alarm', true);
          if (!g.ai.active) {
            const sp = L.get('sd_b').spawn;
            g.dialogue.say('orchard_alarm', {}, { force: true, delay: 1 });
            setTimeout(() => {
              if (g.level !== L || g.ai.active) return;
              g.audio.play('door_open', { pos: { x: sp.x, y: 1, z: sp.z }, vol: 1.4 });
              g.ai.spawn(sp.x, sp.z, 'investigate', { at: { x: plate.obj.position.x, z: plate.obj.position.z }, loud: true, grace: 3 });
              L.state.vars.hunting = true;
            }, 2500);
          }
        },
        gotValve(L, g) { g.setObjective('Fit the valve wheel to the floodgate spindle.'); },
        floodgate(L, g, sock) {
          sock.spin = true;
          g.audio.play('grind', { pos: sock.obj.position });
          setTimeout(() => { sock.spin = false; L.state.vars.gate2 = true; const d = L.get('g_2'); d.unlock(true); d.setOpen(true); }, 2500);
          g.setObjective('Go through the floodgate.');
        },
        gotCrank(L, g) { g.ui.thought('A hand crank. Mara\'s. She said a hatch under the core needs turning.'); g.setFlag('has_crank'); },
        circuit(L, g, panel) {
          if (L.state.solved.includes('p_junction')) return;
          g.ui.openCircuit({ size: 5, tiles: this.circuit }, () => {
            L.state.solved.push('p_junction');
            L.state.vars.gate3 = true;
            g.audio.play('clunk', { pos: panel.obj.position });
            const d = L.get('g_3'); d.unlock(true); setTimeout(() => d.setOpen(true), 1200);
            g.dialogue.say('pump_solved', {}, { force: true, delay: 2 });
            g.setObjective('The Market gate has power. It\'s open.');
            g.resume();
          });
        },
        gotCard(L, g) { g.dialogue.say('market_card', {}, { force: true, delay: 1 }); g.setObjective('Use the maintenance card on the maintenance building.'); },
        maintOpen(L, g) { g.ui.thought('Green. The door unlatches.'); },
        secretPanel(L, g, panel) {
          L.state.solved.push('p_loose');
          for (const e of L.entities) if (e.type === 'mover' && e.group === 'secret') e.set(false);
          panel.obj.visible = false;
          g.director.record('secret', 'secret_room');
          g.ui.thought('The panel gives. There\'s a room behind it.');
        },
        async descend(L, g) {
          g.dialogue.say('hatch_open', {}, { force: true });
          g.audio.play('clunk');
          g.ai.despawn();
          g.setFlag('maze_done');
          await new Promise((r) => setTimeout(r, 2500));
          g.levels.goto('facility');
        },
      },
    },
  };
}

// small helper to avoid importing three in level data
import { Color } from 'three';
const THREE_COLOR = Color;
export { NAMES };
