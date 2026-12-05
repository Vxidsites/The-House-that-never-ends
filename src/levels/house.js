// CHAPTER 1 — THE HOUSE
// Wake in a locked bedroom; escape through the vent; find the code (calendar + study note)
// and the deadbolt key (basement, via the padlock key in his bedroom); leave by the front door.
const door = (id, extra = {}) => ({ t: 'door', id, kind: 'wood', ...extra });

export default function makeHouse() {
  return {
    id: 'house', chapter: 1, cell: 1.6, wallHeight: 2.8,
    ambience: 'house', tension: 0.15, surface: 'wood', ceil: 'ceiling', wall: 'plaster',
    env: { bg: 0x050505, fog: [0x0a0907, 0.06], ambient: [0x6a6070, 0.32] },
    map: [
      '################################',
      '#....###..#....#.......#.......#',
      '#....###..#....#.......#.......#',
      '#....===..#....#.......#.......#',
      '#....###..#....#.......#.......#',
      '##1######L###B#####M######Y#####',
      '#..............................#',
      '####K#########..########F#######',
      '#.........#...........#........#',
      '#.........#...........#........#',
      '#.........G...........H........#',
      '#.........#...........#........#',
      '#.........#...........#........#',
      '##2########################3####',
      '##.########################.####',
      '################################',
      '#........#.....#################',
      '#........#.....#################',
      '#........S.....#################',
      '#........#.....#################',
      '#........#.....#################',
      '################################',
    ],
    legend: {
      1: door('d_bedroom', { locked: true, lockedMsg: 'Locked. From the outside. I can hear my own breathing against the wood.' }),
      L: door('d_linen'), B: door('d_bath'), M: door('d_master', { noise: 5 }), Y: door('d_study'),
      K: door('d_kitchen'), F: door('d_foyer'), G: door('d_kitliv'), H: door('d_livfoy'),
      2: door('d_basement', { locked: true, key: 'key_basement', lockedMsg: 'A padlock and chain. The tag on the hasp says CELLAR.', onUnlock: 'basementUnlocked' }),
      3: door('d_front', { kind: 'front', locked: true, key: 'key_deadbolt', requiresFlag: 'front_keypad', flagMsg: 'The keypad beside the door glows red. Four digits. Below it, a brass deadbolt.', lockedMsg: 'The deadbolt is still thrown. I need its key.', onOpen: 'frontOpened', noise: 8, aiCanOpen: false }),
      S: door('d_storage', { noise: 6 }),
    },
    zones: [
      { name: 'Bedroom', rect: [1, 1, 4, 4], floor: 'carpet', wall: 'wallpaper_child', surface: 'carpet', lights: [{ at: [3, 3], color: 0xffc98a, intensity: 2.6, dist: 6 }] },
      { name: 'Linen closet', rect: [8, 1, 9, 4], floor: 'wood_floor', wall: 'plaster', dark: true },
      { name: 'Bathroom', rect: [11, 1, 14, 4], floor: 'tile_white', wall: 'tile_white', surface: 'tile', lights: [{ at: [12, 2], color: 0xdde8ff, intensity: 3.2, dist: 7, flicker: 3 }] },
      { name: 'His room', rect: [16, 1, 22, 4], floor: 'carpet', wall: 'wallpaper_red', surface: 'carpet', lights: [{ at: [18, 3], color: 0xffb070, intensity: 2.2, dist: 7 }] },
      { name: 'Study', rect: [24, 1, 30, 4], floor: 'wood_floor', wall: 'wallpaper_green', lights: [{ at: [26, 2], color: 0xffd090, intensity: 3.2, dist: 8 }] },
      { name: 'Hallway', rect: [1, 6, 30, 6], floor: 'wood_floor', wall: 'wallpaper_green', lights: [{ at: [6, 6], intensity: 2.6, dist: 7 }, { at: [16, 6], intensity: 2.4, dist: 7, flicker: 2 }, { at: [26, 6], intensity: 2.6, dist: 7 }] },
      { name: 'Kitchen', rect: [1, 8, 9, 12], floor: 'tile_check', wall: 'plaster', surface: 'tile', lights: [{ at: [5, 10], color: 0xfff0d0, intensity: 4.5, dist: 9 }] },
      { name: 'Living room', rect: [11, 8, 21, 12], floor: 'wood_floor', wall: 'wallpaper_red', lights: [{ at: [12, 9], off: [-0.4, -0.4], y: 1.6, color: 0xffb060, intensity: 2.6, dist: 7, fixture: false }, { at: [19, 11], color: 0xffd090, intensity: 2.6, dist: 7 }] },
      { name: 'Foyer', rect: [23, 8, 30, 12], floor: 'wood_floor', wall: 'wallpaper_green', lights: [{ at: [27, 10], color: 0xffe0b0, intensity: 3.4, dist: 8 }] },
      { name: 'Stairs', rect: [2, 14, 2, 14], floor: 'wood_floor', wall: 'plaster', dark: true },
      { name: 'Porch', rect: [27, 14, 27, 14], floor: 'wood_floor', wall: 'brick' },
      { name: 'Basement', rect: [1, 16, 8, 20], floor: 'concrete_floor', wall: 'brick', ceil: 'concrete_floor', surface: 'concrete', dark: true, lights: [{ at: [4, 18], color: 0xff9a40, intensity: 1.6, dist: 6, flicker: 1.3 }] },
      { name: 'Storage', rect: [10, 16, 14, 20], floor: 'concrete_floor', wall: 'brick', ceil: 'concrete_floor', surface: 'concrete', dark: true },
    ],
    entities: [
      // bedroom
      { t: 'hide', id: 'h_kidbed', model: 'bed', at: [1, 1], off: [-0.22, 0.62], rot: 0, label: 'bed' },
      { t: 'note', id: 'n_scratched', doc: 'd_scratched', at: [2, 3], off: [-0.2, 0.2], label: 'Read the folded note' },
      { t: 'container', id: 'c_toybox', model: 'toychest', at: [4, 1], against: 'N', label: 'toy chest', contains: ['screwdriver'] },
      { t: 'prop', model: 'desk', at: [3, 4], against: 'S' },
      { t: 'prop', model: 'chair', at: [3, 4], off: [0, -0.55], rot: 0 },
      { t: 'prop', model: 'picture', at: [2, 1], wall: 'N', text: '☼', bg: '#6f84a0', solid: false },
      { t: 'panel', id: 'p_vent', model: 'vent_grate', at: [4, 3], wall: 'E', label: 'Vent grate', action: 'openVent', solid: true },
      { t: 'camera', id: 'cam_bedroom', name: 'CAM 04 — BLUE ROOM', at: [4, 4], wall: 'S', yaw: 225, sweep: 5, feedOnly: true, pitch: 30 },
      { t: 'silhouette', at: [1, 2], off: [-0.2, 0], sitting: true },
      // linen closet
      { t: 'prop', model: 'shelf', at: [9, 1], against: 'N' },
      { t: 'hide', id: 'h_linen', model: 'wardrobe', at: [8, 1], against: 'N', label: 'linen cupboard' },
      { t: 'item', id: 'i_bat_linen', item: 'battery', at: [9, 1], off: [0.2, -0.55], y: 0.78 },
      { t: 'prop', model: 'boxes', at: [9, 3], against: 'E' },
      // bathroom
      { t: 'hide', id: 'h_tub', model: 'bathtub', at: [11, 2], off: [-0.35, 0.8], rot: 0, label: 'bathtub' },
      { t: 'container', id: 'c_mirror', model: 'sink', at: [14, 1], against: 'N', label: 'mirror cabinet', contains: ['flashlight'] },
      { t: 'prop', model: 'toilet', at: [14, 3], against: 'E' },
      // his room
      { t: 'hide', id: 'h_masterbed', model: 'bed', at: [19, 1], off: [0, 0.62], rot: 0, label: 'bed' },
      { t: 'container', id: 'c_nightstand', model: 'nightstand', at: [21, 1], against: 'N', label: 'nightstand', contains: ['key_basement'], noise: 3, onSearch: 'gotPadlockKey' },
      { t: 'hide', id: 'h_master_wardrobe', model: 'wardrobe', at: [16, 3], against: 'W', label: 'wardrobe' },
      { t: 'container', id: 'c_dresser', model: 'dresser', at: [22, 4], against: 'E', label: 'dresser', contains: [['battery', 1]] },
      { t: 'prop', model: 'chair', at: [21, 3], rot: -120 },
      { t: 'prop', model: 'picture', at: [18, 1], wall: 'N', text: 'A.V.', bg: '#5a4a38', solid: false },
      // study
      { t: 'prop', model: 'desk', at: [26, 1], against: 'N' },
      { t: 'note', id: 'n_study', doc: 'd_study_note', at: [26, 1], off: [0, -0.45], y: 0.78, label: 'Read the note on the desk' },
      { t: 'monitor', id: 'm_study', at: [29, 1], against: 'N', cams: ['cam_hall', 'cam_kitchen', 'cam_foyer', 'cam_bedroom'], label: 'Watch the monitors' },
      { t: 'prop', model: 'bookshelf', at: [24, 2], against: 'W', examine: 'Puzzle books. "Mazes for Clever Children". In every one, someone has inked over the exits.', examineLabel: 'Look at the books' },
      { t: 'prop', model: 'bookshelf', at: [24, 4], against: 'W' },
      { t: 'container', id: 'c_filing', model: 'filing', at: [30, 3], against: 'E', label: 'filing cabinet', doc: 'd_closure' },
      { t: 'hide', id: 'h_studytable', model: 'table', at: [27, 3], rot: 0, label: 'table' },
      { t: 'prop', model: 'armchair', at: [25, 1], rot: 150 },
      // hallway
      { t: 'camera', id: 'cam_hall', name: 'CAM 01 — HALL', at: [30, 6], wall: 'E', sweep: 14, range: 15, speed: 0.4 },
      { t: 'note', id: 'n_rules', doc: 'd_rules', model: 'wall_note', at: [12, 6], wall: 'N', label: 'Read the framed rules' },
      { t: 'prop', model: 'clock', at: [6, 6], against: 'S', examine: 'Stopped at 7:40. Breakfast is at seven.', examineLabel: 'Look at the clock' },
      { t: 'container', id: 'c_halltable', model: 'nightstand', at: [21, 6], against: 'N', label: 'hall table', contains: ['battery'] },
      { t: 'prop', model: 'picture', at: [3, 6], wall: 'S', text: '⌂', bg: '#3f4a3a', solid: false },
      // kitchen
      { t: 'container', id: 'c_drawers', model: 'counter', at: [2, 8], against: 'N', label: 'kitchen drawers', contains: [['battery', 2]] },
      { t: 'prop', model: 'stove', at: [6, 8], against: 'N' },
      { t: 'prop', model: 'kitchen_sink', at: [7, 8], against: 'N', off: [0.2, 0] },
      { t: 'prop', model: 'fridge', at: [9, 8], against: 'N', examine: 'Twelve identical lunchboxes, each labelled with a number. Number thirteen is new.', examineLabel: 'Open the fridge' },
      { t: 'note', id: 'n_calendar', doc: 'd_calendar', model: 'calendar', at: [1, 10], wall: 'W', label: 'Look at the calendar' },
      { t: 'hide', id: 'h_kitchentable', model: 'table', at: [5, 11], rot: 90, label: 'kitchen table' },
      { t: 'prop', model: 'chair', at: [4, 11], rot: 90 },
      { t: 'prop', model: 'chair', at: [6, 11], rot: -90 },
      { t: 'hide', id: 'h_pantry', model: 'wardrobe', at: [9, 12], against: 'E', label: 'pantry' },
      { t: 'camera', id: 'cam_kitchen', name: 'CAM 02 — KITCHEN', at: [9, 9], wall: 'E', sweep: 35, range: 11 },
      // living room
      { t: 'prop', model: 'rug', at: [15, 10], solid: false },
      { t: 'prop', model: 'tv', at: [15, 8], against: 'N' },
      { t: 'prop', model: 'sofa', at: [15, 11], rot: 180 },
      { t: 'prop', model: 'armchair', at: [12, 10], rot: 90 },
      { t: 'prop', model: 'lamp', at: [12, 9], off: [-0.4, -0.4] },
      { t: 'prop', model: 'bookshelf', at: [21, 9], against: 'E' },
      { t: 'prop', model: 'clock', at: [11, 12], against: 'W', examine: 'Carved into the base, tiny: "A.V. was here. A.V. is always here."', examineLabel: 'Look closer at the clock' },
      { t: 'note', id: 'n_drawing', doc: 'd_drawing', at: [17, 9], label: 'Pick up the drawing' },
      { t: 'hide', id: 'h_dining', model: 'table', at: [19, 11], rot: 0, label: 'dining table' },
      { t: 'prop', model: 'chair', at: [19, 12], rot: 180, off: [0.4, -0.2] },
      // foyer
      { t: 'keypad', id: 'k_front', at: [28, 12], wall: 'S', code: '1103', flag: 'front_keypad', title: 'Front door', onSolve: 'keypadSolved' },
      { t: 'prop', model: 'coat_rack', at: [23, 12] },
      { t: 'container', id: 'c_shoes', model: 'dresser', at: [30, 9], against: 'E', label: 'shoe cabinet', emptyMsg: 'Small shoes. Lots of them. None my size, all different.' },
      { t: 'camera', id: 'cam_foyer', name: 'CAM 03 — FRONT DOOR', at: [23, 8], wall: 'N', yaw: 45, sweep: 30, range: 12 },
      { t: 'hide', id: 'h_coats', model: 'wardrobe', at: [30, 11], against: 'E', label: 'coat closet' },
      // stairs
      { t: 'stairs', id: 's_down', at: [2, 14], to: [2, 17], yaw: Math.PI, label: 'Go down to the cellar' },
      // basement
      { t: 'stairs', id: 's_up', at: [1, 16], to: [2, 12], yaw: 0, up: true, label: 'Go back upstairs' },
      { t: 'hide', id: 'h_bench', model: 'workbench', at: [5, 16], against: 'N', kind: 'under', label: 'workbench' },
      { t: 'item', id: 'i_deadbolt', item: 'key_deadbolt', at: [5, 16], off: [0.3, -0.05], y: 0.94, onTake: 'gotDeadbolt' },
      { t: 'prop', model: 'boiler', at: [7, 20], against: 'S' },
      { t: 'prop', model: 'shelf', at: [8, 17], against: 'E' },
      { t: 'prop', model: 'barrel', at: [1, 20] },
      { t: 'prop', model: 'crate', at: [2, 20] },
      { t: 'item', id: 'i_bat_base', item: 'battery', at: [8, 17], off: [0.55, 0], y: 0.78 },
      // storage
      { t: 'prop', model: 'crate', at: [10, 16] },
      { t: 'prop', model: 'boxes', at: [11, 20] },
      { t: 'prop', model: 'shelf', at: [12, 16], against: 'N' },
      { t: 'hide', id: 'h_storage', model: 'wardrobe', at: [14, 16], against: 'E', label: 'old wardrobe' },
      { t: 'container', id: 'c_shoebox', model: 'boxes', at: [14, 20], against: 'S', label: 'boxes under a sheet', doc: 'e_polaroids', noise: 1.5 },
    ],
    patrol: [[5, 6], [15, 6], [25, 6], [4, 10], [15, 9], [27, 10], [19, 3, 0.5], [27, 3], [12, 2], [4, 18, -0.6], [12, 18, -0.6]],
    monitorPoint: { at: [29, 2], face: [29, 1] },
    links: [[2, 14, 1, 16]],
    spawns: { start: { at: [2, 2], off: [0.4, 0], face: 'E' } },
    triggers: [
      { id: 'vent_use', rect: [5, 3, 7, 3], once: false, onEnter: (L, g) => g.director.record('shortcut', 'house_vent') },
      { id: 'linen', rect: [8, 1, 9, 4], checkpoint: 'cp_linen', onEnter: (L, g) => L.def.script.wakeHim(L, g) },
      { id: 'kitchen', rect: [1, 8, 9, 12], checkpoint: 'cp_kitchen' },
      { id: 'foyer', rect: [23, 8, 30, 12], checkpoint: 'cp_foyer', onEnter: (L, g) => { if (!g.flag('front_seen')) { g.setFlag('front_seen'); g.setObjective('The front door: a keypad and a deadbolt. Find the code and the key.'); } } },
      { id: 'basement', rect: [1, 16, 8, 20], checkpoint: 'cp_basement', onEnter: (L, g) => g.ui.thought('Cold. It smells like rust and wet stone.') },
      { id: 'storage_enter', rect: [10, 16, 14, 20], onEnter: (L, g) => g.ui.thought('Something is under that sheet in the corner.') },
    ],
    script: {
      onLoad(L, g, { fresh }) {
        if (fresh) {
          g.setObjective('Find a way out of the bedroom.');
          setTimeout(() => g.ui.thought('My head hurts. Where… is this?'), 1800);
          setTimeout(() => g.ui.hint('<kbd>W A S D</kbd> move · <kbd>Mouse</kbd> look · <kbd>E</kbd> interact · <kbd>C</kbd> crouch · <kbd>Shift</kbd> sprint · <kbd>Tab</kbd> pockets · <kbd>J</kbd> journal', 12), 3500);
        }
        if (L.state.solved.includes('p_vent')) this.removeGrate(L);
        if (g.flag('house_awake')) {
          const pts = L.def.patrol;
          const p = g.player.pos;
          let best = pts[0], bd = 0;
          for (const q of pts) { const c = L.center(q[0], q[1]); const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > bd && q[2] === undefined) { bd = d; best = q; } }
          const c = L.center(best[0], best[1]);
          g.ai.spawn(c.x, c.z, 'patrol', { grace: 6 });
        }
      },
      removeGrate(L) {
        const e = L.get('p_vent');
        if (!e) return;
        e.obj.rotation.x = -1.4; e.obj.position.y = 0.02;
        const pos = e.obj.position;
        e.obj.position.x -= 0.4;
        for (const c of e.colliders || []) L.removeCollider(c);
        e.colliders = [];
        e.interact = null;
        void pos;
      },
      wakeHim(L, g) {
        if (g.flag('house_awake')) return;
        g.setFlag('house_awake');
        g.setObjective('Find a way out of the house. Stay quiet — he\'s listening.');
        g.audio.play('door_close', { pos: { x: 30, y: 1, z: 4 }, vol: 1.2 });
        setTimeout(() => {
          if (g.level !== L) return;
          const c = L.center(19, 2);
          g.ai.spawn(c.x, c.z, 'scripted', { to: L.center(5, 10), speed: 1.3, grace: 5, onArrive: () => g.ai.setState('patrol') });
          g.ui.thought('A door. Footsteps — heavy ones.');
          g.dialogue.say('first_hear', {}, { force: true });
          g.ui.hint('Running is loud. Crouch <kbd>C</kbd> to move quietly. Hide in wardrobes or under beds and tables with <kbd>E</kbd>. The eye at the top of the screen means he is noticing you.', 12);
        }, 1600);
      },
      actions: {
        openVent(L, g) {
          if (!g.inventory.has('screwdriver')) { g.ui.thought('Four screws hold the grate. My fingers can\'t turn them.'); return; }
          g.audio.play('unlock', { pos: L.get('p_vent').obj.position });
          g.audio.play('clunk', { pos: L.get('p_vent').obj.position, vol: 0.5 });
          g.emitNoise(L.get('p_vent').obj.position.x, L.get('p_vent').obj.position.z, 3, 'vent');
          L.state.solved.push('p_vent');
          L.def.script.removeGrate(L);
          g.ui.thought('The grate comes away. It\'s a tight crawl — I\'ll have to crouch.');
          g.setObjective('Crawl through the vent (hold C to crouch).');
        },
        gotPadlockKey(L, g) { g.ui.thought('A small key. The tag says CELLAR.'); },
        basementUnlocked(L, g) { g.ui.thought('The chain slides off.'); },
        gotDeadbolt(L, g) {
          g.ui.thought('The brass key. It was just… left here. On the bench. Like it was waiting.');
          if (!g.flag('front_keypad')) g.setObjective('I have the deadbolt key. Now the front door code.');
          else g.setObjective('Unlock the front door.');
        },
        keypadSolved(L, g) {
          g.ui.thought('Green light. One lock left.');
          g.setObjective(g.inventory.has('key_deadbolt') ? 'Unlock the front door.' : 'The keypad accepted the date. Now the deadbolt key.');
        },
        async frontOpened(L, g) {
          g.ui.thought('Air. Cold air.');
          g.ai.despawn();
          await new Promise((r) => setTimeout(r, 1200));
          g.levels.goto('courtyard');
        },
      },
    },
  };
}
