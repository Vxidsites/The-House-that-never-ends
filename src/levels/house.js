import * as THREE from 'three';
import { carveMap } from './carve.js';
import { canvasTexture } from '../world/Textures.js';

// CHAPTER 1 — THE HOUSE
// A real house: thin walls on a 25 cm grid, furnished rooms, boarded windows. He isn't inside.
// He's outside, walking the gravel, watching through the cameras, ringing the hall phone.
// Out through the vent; padlock key in his room; deadbolt key in the cellar; the door code
// is the date on the kitchen calendar.

const C = 0.25;                       // cell size (m)
const c = (m) => Math.round(m / C);   // metres -> cell
const R = (x0, z0, x1, z1) => [c(x0), c(z0), c(x1) - 1, c(z1) - 1]; // metre rect -> inclusive cell rect
const rect = (x0, z0, x1, z1, ch = '.') => [...R(x0, z0, x1, z1), ch];

const MAP = carveMap(84, 100, {
  rooms: [
    rect(0.25, 0.25, 4.25, 4.25),     // bedroom
    rect(5.5, 0.25, 8.0, 4.25),       // bathroom
    rect(8.25, 0.25, 13.5, 4.25),     // his room
    rect(13.75, 0.25, 19.75, 4.25),   // study
    rect(0.25, 4.5, 19.75, 6.0),      // hallway
    rect(0.25, 6.25, 6.0, 13.75),     // kitchen
    rect(6.25, 6.25, 14.0, 13.75),    // living / dining
    rect(14.25, 6.25, 19.75, 13.75),  // foyer
    rect(1.0, 14.0, 2.0, 15.0),       // cellar stair landing
    rect(16.5, 14.0, 17.5, 15.0),     // front step
    rect(0.25, 17.0, 10.0, 24.0),     // cellar
    rect(10.25, 17.0, 15.0, 24.0),    // storage
    rect(4.5, 1.5, 5.25, 4.5, '='),   // the duct inside the wall
    rect(4.25, 1.75, 4.5, 2.5, '='),  // duct mouth (bedroom side)
    rect(8.5, 6.0, 11.0, 6.25),       // archway hall -> dining
  ],
  marks: [
    ...stripe(1.5, 4.25, 2.5, 4.5, 'b'), ...stripe(6.25, 4.25, 7.25, 4.5, 'a'), ...stripe(10.0, 4.25, 11.0, 4.5, 'm'),
    ...stripe(16.0, 4.25, 17.0, 4.5, 's'), ...stripe(2.5, 6.0, 3.5, 6.25, 'k'), ...stripe(16.5, 6.0, 17.5, 6.25, 'f'),
    ...stripe(6.0, 9.5, 6.25, 10.5, 'g'), ...stripe(14.0, 9.5, 14.25, 10.5, 'h'),
    ...stripe(16.5, 13.75, 17.5, 14.0, '3'), ...stripe(1.0, 13.75, 2.0, 14.0, '2'), ...stripe(10.0, 20.0, 10.25, 21.0, 'S'),
  ],
});
function stripe(x0, z0, x1, z1, ch) {
  const out = [];
  for (let z = c(z0); z < c(z1); z++) for (let x = c(x0); x < c(x1); x++) out.push([x, z, ch]);
  return out;
}

const door = (id, extra = {}) => ({ t: 'door', id, kind: 'wood', width: 0.95, ...extra });
const P = (model, x, z, rot = 0, extra = {}) => ({ t: 'prop', model, pos: [x, z], rot, ...extra });
const deco = (model, x, z, rot = 0, extra = {}) => P(model, x, z, rot, { solid: false, ...extra });
const win = (x, z, rot, extra = {}) => ({ t: 'prop', model: 'window', pos: [x, z], rot, solid: false, ...extra });

export default function makeHouse() {
  return {
    id: 'house', chapter: 1, cell: C, wallHeight: 2.7, ventHeight: 0.95,
    ambience: 'house', tension: 0.18, surface: 'wood', ceil: 'ceiling', wall: 'plaster', trim: 'trim_paint', lightScale: 6,
    env: { bg: 0x050505, fog: [0x0a0907, 0.022], ambient: [0x5a5868, 0.3] },
    map: MAP,
    legend: {
      b: door('d_bedroom', { locked: true, lockedMsg: 'Locked. There\'s a bolt on the other side, I heard it slide.' }),
      a: door('d_bath'), m: door('d_master', { noise: 5 }), s: door('d_study'), k: door('d_kitchen'), f: door('d_foyer'),
      g: door('d_kitliv'), h: door('d_livfoy'),
      2: door('d_basement', { locked: true, key: 'key_basement', lockedMsg: 'Chain and padlock. Somebody wrote CELLAR on the tag.', onUnlock: 'basementUnlocked' }),
      3: door('d_front', { kind: 'front', locked: true, key: 'key_deadbolt', requiresFlag: 'front_keypad', flagMsg: 'There\'s a keypad next to the door with a red light. Four numbers. And a deadbolt under the handle.', lockedMsg: 'The deadbolt\'s still locked. I need that key.', onOpen: 'frontOpened', noise: 8, aiCanOpen: false, width: 1.0 }),
      S: door('d_storage', { noise: 6 }),
    },
    zones: [
      { name: 'Bedroom', rect: R(0.25, 0.25, 4.25, 4.25), floor: 'carpet', wall: 'wallpaper_child', surface: 'carpet', lights: [{ pos: [2.25, 2.3], color: 0xffc98a, intensity: 1.6, dist: 6 }, { pos: [1.75, 0.5], y: 0.85, color: 0xffb060, intensity: 0.7, dist: 3, fixture: false }] },
      { name: 'Bathroom', rect: R(5.5, 0.25, 8.0, 4.25), floor: 'tile_white', wall: 'tile_white', surface: 'tile', lights: [{ pos: [6.75, 2.3], color: 0xdde8ff, intensity: 2.4, dist: 6, flicker: 3 }] },
      { name: 'His room', rect: R(8.25, 0.25, 13.5, 4.25), floor: 'carpet', wall: 'wallpaper_red', surface: 'carpet', lights: [{ pos: [10.9, 2.6], color: 0xffb070, intensity: 1.8, dist: 7 }] },
      { name: 'Study', rect: R(13.75, 0.25, 19.75, 4.25), floor: 'wood_floor', wall: 'wallpaper_green', trim: 'trim_wood', lights: [{ pos: [16.5, 2.4], color: 0xffd090, intensity: 2.0, dist: 7 }, { pos: [15.6, 0.55], y: 1.15, color: 0xffc070, intensity: 0.9, dist: 3.5, fixture: false }] },
      { name: 'Hallway', rect: R(0.25, 4.5, 19.75, 6.25), floor: 'wood_floor', wall: 'wallpaper_green', trim: 'trim_wood', lights: [{ pos: [3, 5.25], intensity: 1.6, dist: 6 }, { pos: [10, 5.25], intensity: 1.5, dist: 6, flicker: 2 }, { pos: [17, 5.25], intensity: 1.6, dist: 6 }] },
      { name: 'Kitchen', rect: R(0.25, 6.25, 6.0, 13.75), floor: 'tile_check', wall: 'plaster', surface: 'tile', lights: [{ pos: [3.2, 8.5], color: 0xfff0d0, intensity: 1.6, dist: 7 }, { pos: [3.2, 12], color: 0xffe0c0, intensity: 1.2, dist: 6, flicker: 1.7 }] },
      { name: 'Dining room', rect: R(6.25, 6.25, 14.0, 9.5), floor: 'wood_floor', wall: 'wallpaper_red', trim: 'trim_wood', lights: [{ pos: [9.2, 8.1], y: 2.2, color: 0xffd0a0, intensity: 1.1, dist: 6 }] },
      { name: 'Living room', rect: R(6.25, 9.5, 14.0, 13.75), floor: 'wood_floor', wall: 'wallpaper_red', trim: 'trim_wood', lights: [{ pos: [13.55, 10.9], y: 1.55, color: 0xffb060, intensity: 1.6, dist: 6, fixture: false }, { pos: [9.5, 11.5], color: 0xffd090, intensity: 1.2, dist: 6 }] },
      { name: 'Foyer', rect: R(14.25, 6.25, 19.75, 13.75), floor: 'wood_floor', wall: 'wallpaper_green', trim: 'trim_wood', lights: [{ pos: [17, 10], color: 0xffe0b0, intensity: 2.2, dist: 7 }] },
      { name: 'Stairs', rect: R(1.0, 14.0, 2.0, 15.0), floor: 'wood_floor', wall: 'plaster', dark: true },
      { name: 'Porch', rect: R(16.5, 14.0, 17.5, 15.0), floor: 'wood_floor', wall: 'brick' },
      { name: 'Cellar', rect: R(0.25, 17.0, 10.0, 24.0), floor: 'concrete_floor', wall: 'brick', ceil: 'concrete_floor', trim: false, surface: 'concrete', dark: true, lights: [{ pos: [5, 20], color: 0xff9a40, intensity: 1.2, dist: 7, flicker: 1.3 }] },
      { name: 'Storage', rect: R(10.25, 17.0, 15.0, 24.0), floor: 'concrete_floor', wall: 'brick', ceil: 'concrete_floor', trim: false, surface: 'concrete', dark: true },
    ],
    entities: [
      // ---- bedroom ----
      win(2.25, 0.25, 0, { boards: true, curtainColor: 0x34465a }),
      P('radiator', 2.25, 0.34, 0),
      { t: 'hide', id: 'h_kidbed', model: 'bed', pos: [0.85, 1.38], rot: 0, label: 'bed' },
      P('nightstand', 1.75, 0.5, 0),
      deco('teddy', 0.75, 0.62, 0.3, { y: 0.55 }),
      { t: 'container', id: 'c_toybox', model: 'toychest', pos: [3.6, 0.55], rot: 0, label: 'toy chest', contains: ['screwdriver'] },
      P('desk', 3.3, 3.92, 180), P('chair', 3.3, 3.3, 0),
      deco('book_stack', 2.95, 3.95, 0.4, { y: 0.77 }),
      deco('rug', 2.4, 2.4, 0), deco('toys', 2.6, 2.9, 0),
      { t: 'note', id: 'n_scratched', doc: 'd_scratched', pos: [1.6, 2.5], label: 'Pick up the folded note' },
      deco('picture', 4.23, 1.0, -90, { text: '☼', bg: '#6f84a0' }), deco('picture', 4.23, 3.3, -90, { text: '⌂', bg: '#8a6a5a' }),
      { t: 'panel', id: 'p_vent', model: 'vent_grate', w: 0.78, pos: [4.24, 2.125], rot: -90, label: 'Vent cover', action: 'openVent', solid: true },
      { t: 'camera', id: 'cam_bedroom', name: 'CAM 4  BLUE ROOM', pos: [4.1, 4.1], y: 2.45, yaw: 225, sweep: 5, feedOnly: true, pitch: 30 },
      { t: 'silhouette', pos: [0.85, 1.7], sitting: true },
      // ---- bathroom ----
      { t: 'hide', id: 'h_tub', model: 'bathtub', pos: [5.95, 1.15], rot: 0, label: 'bathtub' },
      P('toilet', 7.65, 1.0, -90),
      { t: 'container', id: 'c_mirror', model: 'sink', pos: [7.77, 3.0], rot: -90, label: 'cabinet under the sink', contains: ['flashlight'] },
      deco('towel_rack', 5.52, 3.3, 90), P('laundry', 5.9, 3.85),
      win(6.75, 0.25, 0, { w: 0.7, h: 0.6, sill: 1.55, curtains: false }),
      // ---- his room ----
      win(12.5, 0.25, 0, { boards: true }),
      { t: 'hide', id: 'h_masterbed', model: 'bed', pos: [10.9, 1.33], rot: 0, label: 'bed' },
      { t: 'container', id: 'c_nightstand', model: 'nightstand', pos: [9.95, 0.5], rot: 0, label: 'nightstand', contains: ['key_basement'], noise: 3, onSearch: 'gotPadlockKey' },
      P('nightstand', 11.9, 0.5, 0),
      { t: 'hide', id: 'h_master_wardrobe', model: 'wardrobe', pos: [8.57, 3.2], rot: 90, label: 'wardrobe' },
      { t: 'container', id: 'c_dresser', model: 'dresser', pos: [13.24, 3.2], rot: -90, label: 'dresser', contains: ['battery'] },
      deco('mirror', 13.48, 1.6, -90),
      P('chair', 12.7, 1.9, -120), deco('rug', 10.9, 2.9, 0),
      deco('picture', 9.0, 0.27, 0, { text: 'A.V.', bg: '#5a4a38' }), deco('wall_clock', 12.0, 4.23, 180),
      // ---- study ----
      P('desk', 16.0, 0.58, 0),
      { t: 'note', id: 'n_study', doc: 'd_study_note', pos: [16.2, 0.55], y: 0.78, label: 'Read the note on the desk' },
      deco('lamp', 15.4, 0.45, 0, { scale: 0.45, y: 0.75 }),
      { t: 'monitor', id: 'm_study', pos: [18.6, 0.61], rot: 0, cams: ['cam_hall', 'cam_kitchen', 'cam_living', 'cam_foyer', 'cam_bedroom', 'cam_yard_ext'], label: 'Look at the monitors' },
      P('bookshelf', 13.94, 1.5, 90, { examine: 'Puzzle books. Mazes for Clever Children, volumes one to six. Somebody filled in every exit with black pen.', examineLabel: 'Look at the books' }),
      P('bookshelf', 13.94, 2.8, 90),
      { t: 'container', id: 'c_filing', model: 'filing', pos: [19.43, 3.6], rot: -90, label: 'filing cabinet', doc: 'd_closure' },
      { t: 'hide', id: 'h_studytable', model: 'table', pos: [16.6, 3.1], rot: 0, label: 'table' },
      P('chair', 16.2, 2.5, 0), P('armchair', 14.8, 3.6, 150),
      win(19.75, 2.2, -90, { boards: true }), P('plant', 19.3, 0.6),
      // ---- hallway ----
      { t: 'camera', id: 'cam_hall', name: 'CAM 1  HALL', pos: [19.68, 5.25], y: 2.4, yaw: -90, sweep: 12, range: 15, speed: 0.4 },
      { t: 'note', id: 'n_rules', doc: 'd_rules', model: 'wall_note', pos: [12.5, 4.51], rot: 0, label: 'Read the framed rules' },
      P('clock', 5.0, 5.82, 180, { examine: 'Stopped at twenty to eight.', examineLabel: 'Look at the clock' }),
      P('side_table', 14.5, 5.78, 180),
      { t: 'panel', id: 'p_phone', model: 'phone', pos: [14.5, 5.76], y: 0.62, rot: 180, label: 'Pick up the phone', action: 'phone' },
      { t: 'container', id: 'c_halltable', model: 'nightstand', pos: [8.0, 4.73], rot: 0, label: 'hall table', contains: ['battery'] },
      deco('picture', 4.0, 4.52, 0, { text: '⌂', bg: '#3f4a3a' }), deco('picture', 12.0, 5.98, 180, { text: '', bg: '#4a3a30' }), deco('picture', 18.0, 4.52, 0, { text: '', bg: '#3a4048' }),
      P('radiator', 18.5, 4.55, 0), deco('debris', 4.9, 4.9),
      // ---- kitchen ----
      { t: 'container', id: 'c_drawers', model: 'counter', pos: [0.56, 7.2], rot: 90, label: 'kitchen drawers', contains: [['battery', 2]] },
      P('kitchen_sink', 0.56, 8.8, 90), P('stove', 0.57, 10.45, 90), P('fridge', 0.62, 12.1, 90, { examine: 'Twelve lunchboxes lined up on the shelves, each one with a number on the lid. The thirteenth looks brand new.', examineLabel: 'Open the fridge' }),
      deco('upper_cabinet', 0.43, 7.2, 90), deco('upper_cabinet', 0.43, 10.45, 90),
      win(0.25, 8.8, 90, { sill: 1.05, curtainColor: 0x8a8a6a }),
      deco('bottle', 0.6, 6.7, 0, { y: 0.93 }), deco('bottle', 0.55, 7.6, 0, { y: 0.93, color: 0x5a3a1a }), deco('pot', 0.57, 10.3, 0, { y: 0.9 }), deco('mug', 0.6, 9.5, 0, { y: 0.93 }),
      { t: 'note', id: 'n_calendar', doc: 'd_calendar', model: 'calendar', pos: [4.6, 6.26], rot: 0, label: 'Look at the calendar' },
      { t: 'hide', id: 'h_kitchentable', model: 'table', pos: [3.6, 10.0], rot: 90, label: 'kitchen table' },
      P('chair', 3.0, 9.6, 90), P('chair', 3.0, 10.4, 90), P('chair', 4.2, 9.6, -90), P('chair', 4.2, 10.4, -90),
      deco('place_setting', 3.55, 9.5, 90, { y: 0.81 }), deco('place_setting', 3.65, 10.5, -90, { y: 0.81 }), deco('mug', 3.8, 10.1, 0, { y: 0.81 }),
      { t: 'hide', id: 'h_pantry', model: 'wardrobe', pos: [5.69, 12.6], rot: -90, label: 'pantry' },
      P('washer', 3.5, 13.45, 180), P('mop_bucket', 4.6, 13.4), deco('debris', 2.5, 12.6),
      { t: 'camera', id: 'cam_kitchen', name: 'CAM 2  KITCHEN', pos: [5.93, 6.32], y: 2.4, yaw: 225, sweep: 30, range: 11 },
      // ---- dining / living ----
      P('sideboard', 6.48, 7.6, 90),
      { t: 'hide', id: 'h_dining', model: 'table', pos: [9.2, 8.1], rot: 0, label: 'dining table' },
      P('chair', 8.6, 7.4, 180), P('chair', 9.8, 7.4, 180), P('chair', 8.6, 8.8, 0), P('chair', 9.8, 8.8, 0),
      deco('place_setting', 8.6, 7.85, 180, { y: 0.81 }), deco('place_setting', 9.8, 8.35, 0, { y: 0.81 }), deco('bottle', 9.2, 8.1, 0, { y: 0.81, color: 0x4a1a1a }),
      P('piano', 13.7, 7.6, -90, { examine: 'One key is missing from the middle. Someone taped a note over the gap: SHH.', examineLabel: 'Look at the piano' }),
      { t: 'prop', id: 'tv', model: 'tv', pos: [11.8, 13.5], rot: 180 },
      P('sofa', 11.8, 11.0, 0), P('coffee_table', 11.8, 12.2, 0), P('armchair', 10.0, 11.9, 90),
      deco('rug', 11.8, 12.0, 0, { scale: 1.3 }), P('lamp', 13.55, 10.9),
      { t: 'note', id: 'n_drawing', doc: 'd_drawing', pos: [11.6, 12.25], y: 0.45, label: 'Look at the drawing' },
      P('bookshelf', 6.45, 12.6, 90), deco('wall_clock', 6.27, 11.0, 90),
      win(8.2, 13.75, 180, { id: 'w_liv1' }), win(10.2, 13.75, 180, { id: 'w_liv2' }),
      P('plant', 13.55, 13.3), deco('book_stack', 6.6, 12.5, 0, { y: 0.97 }),
      { t: 'camera', id: 'cam_living', name: 'CAM 3  LIVING ROOM', pos: [13.93, 6.32], y: 2.4, yaw: 225, sweep: 30, range: 13 },
      // ---- foyer ----
      { t: 'keypad', id: 'k_front', pos: [18.05, 13.73], rot: 180, code: '1103', flag: 'front_keypad', title: 'Front door', onSolve: 'keypadSolved' },
      deco('coat_hooks', 19.73, 8.0, -90),
      { t: 'container', id: 'c_shoes', model: 'shoe_rack', pos: [19.55, 11.0], rot: -90, label: 'shoe rack', emptyMsg: 'Kids\' shoes. Lots of different sizes. None of them are mine.' },
      deco('mirror', 14.27, 8.0, 90), P('bench', 15.4, 13.4, 180), P('plant', 14.7, 6.7),
      { t: 'hide', id: 'h_coats', model: 'wardrobe', pos: [19.43, 12.9], rot: -90, label: 'coat cupboard' },
      win(19.75, 9.5, -90, { id: 'w_foyer', curtainColor: 0x4a4a3a }),
      { t: 'camera', id: 'cam_foyer', name: 'CAM 5  FRONT DOOR', pos: [14.32, 6.32], y: 2.4, yaw: 135, sweep: 30, range: 12 },
      // ---- stairs ----
      { t: 'stairs', id: 's_down', pos: [1.5, 14.5], to: [c(1.5), c(18.6)], yaw: Math.PI, label: 'Go down to the cellar' },
      { t: 'stairs', id: 's_up', pos: [1.0, 17.6], to: [c(1.5), c(13.0)], yaw: 0, up: true, label: 'Go back up' },
      // ---- cellar ----
      { t: 'hide', id: 'h_bench', model: 'workbench', pos: [4.5, 17.4], rot: 0, kind: 'under', label: 'workbench' },
      deco('pegboard', 4.5, 17.02, 0),
      { t: 'item', id: 'i_deadbolt', item: 'key_deadbolt', pos: [4.85, 17.32], y: 0.94, onTake: 'gotDeadbolt' },
      P('boiler', 9.3, 23.3), P('water_heater', 8.2, 23.55), P('shelf', 9.75, 19.5, -90),
      { t: 'item', id: 'i_bat_base', item: 'battery', pos: [9.8, 19.3], y: 0.78 },
      P('paint_cans', 7.2, 17.4), P('barrel', 0.8, 23.4), P('crate', 1.9, 23.3, 15), P('boxes', 3.2, 23.4), deco('debris', 5.5, 21.5), deco('debris', 2.5, 19.5),
      // ---- storage ----
      P('crate', 10.9, 17.6), P('crate', 11.0, 18.6, 30), P('boxes', 12.0, 23.4), P('shelf', 12.8, 17.25, 0),
      { t: 'hide', id: 'h_storage', model: 'wardrobe', pos: [14.67, 17.8], rot: -90, label: 'old wardrobe' },
      { t: 'container', id: 'c_shoebox', model: 'boxes', pos: [14.5, 23.5], rot: 180, label: 'boxes under a sheet', doc: 'e_polaroids', noise: 1.5 },
      deco('debris', 12.5, 21.0),
    ],
    patrol: [],
    spawns: { start: { pos: [2.6, 2.0], face: 'W' } },
    triggers: [
      { id: 'vent_use', rect: R(4.5, 1.5, 5.25, 4.25), once: false, onEnter: (L, g) => g.director.record('shortcut', 'house_vent') },
      { id: 'hall', rect: R(0.25, 4.5, 19.75, 6.0), checkpoint: 'cp_hall', onEnter: (L, g) => L.def.script.reachHall(L, g) },
      { id: 'kitchen', rect: R(0.25, 6.25, 6.0, 13.75), checkpoint: 'cp_kitchen' },
      { id: 'living', rect: R(6.25, 9.5, 14.0, 13.75), onEnter: (L, g) => L.def.script.tvOn(L, g) },
      { id: 'foyer', rect: R(14.25, 6.25, 19.75, 13.75), checkpoint: 'cp_foyer', onEnter: (L, g) => { if (!g.flag('front_seen')) { g.setFlag('front_seen'); g.setObjective('Front door: a keypad and a deadbolt. Find the code and the key.'); } } },
      { id: 'cellar', rect: R(0.25, 17.0, 10.0, 24.0), checkpoint: 'cp_cellar', onEnter: (L, g) => g.ui.thought('Cold down here. Smells like rust and wet stone.') },
      { id: 'storage_in', rect: R(10.25, 17.0, 15.0, 24.0), onEnter: (L, g) => g.ui.thought('There\'s something under that sheet in the corner.') },
    ],
    script: {
      onLoad(L, g, { fresh }) {
        g.engine.renderer.localClippingEnabled = true;
        if (fresh) {
          g.setObjective('Get out of the bedroom.');
          setTimeout(() => g.ui.thought('My head hurts. Where am I?'), 1800);
          setTimeout(() => g.ui.hint('<kbd>W A S D</kbd> move · <kbd>E</kbd> use · <kbd>C</kbd> crouch · <kbd>Shift</kbd> run · <kbd>Tab</kbd> inventory · <kbd>J</kbd> notes', 10), 3500);
        }
        if (L.state.solved.includes('p_vent')) this.removeGrate(L);
        this.eventT = 35;
        this.windowFx(L);
      },
      removeGrate(L) {
        const e = L.get('p_vent');
        if (!e) return;
        e.obj.rotation.x = -1.45; e.obj.position.y = 0.02; e.obj.position.x -= 0.45;
        for (const col of e.colliders || []) L.removeCollider(col);
        e.colliders = [];
        e.interact = null;
      },
      // a shape that slides past the living-room windows, clipped to the glass
      windowFx(L) {
        const tex = canvasTexture(128, 256, (x, w, h) => {
          x.fillStyle = '#000';
          x.beginPath(); x.ellipse(w / 2, 52, 26, 32, 0, 0, 7); x.fill();
          x.beginPath(); x.moveTo(10, 256); x.quadraticCurveTo(14, 96, w / 2, 86); x.quadraticCurveTo(w - 14, 96, w - 10, 256); x.fill();
        });
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.5), mat);
        m.rotation.y = Math.PI;
        m.position.set(-10, 1.5, 13.734);
        m.visible = false;
        L.root.add(m);
        mat.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -9.66), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10.74), new THREE.Plane(new THREE.Vector3(0, -1, 0), 2.19), new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.91)];
        this.shadow = m;
      },
      passWindow(L, g) {
        const m = this.shadow;
        if (!m) return;
        m.visible = true;
        this.pass = { t: 0, from: 11.1, to: 9.3 };
        g.audio.play('step_gravel', { pos: { x: 10, y: 1, z: 14.6 }, vol: 1.3 });
      },
      update(L, dt) {
        const g = L.game;
        if (this.pass) {
          this.pass.t += dt / 3.2;
          const k = Math.min(1, this.pass.t);
          this.shadow.position.x = this.pass.from + (this.pass.to - this.pass.from) * k;
          if (Math.random() < dt * 2) g.audio.play('step_gravel', { pos: { x: this.shadow.position.x, y: 1, z: 14.8 }, vol: 1 });
          if (k >= 1) { this.pass = null; this.shadow.visible = false; }
        }
        if (this.ringing) {
          this.ringT -= dt;
          if (this.ringT <= 0) { this.ringT = 2.2; this.rings++; const ph = L.get('p_phone').obj.position; g.audio.tone({ wave: 'square', freq: 860, dur: 0.45, vol: 0.05, filter: 2200, pos: ph }); g.audio.tone({ wave: 'square', freq: 860, dur: 0.45, vol: 0.05, filter: 2200, pos: ph, when: 0.55 }); }
          if (this.rings > 9) this.ringing = false;
        }
        // he walks around the house; you hear him on the gravel, see him pass a window, hear him knock
        if (!g.flag('house_awake') || g.mode !== 'playing') return;
        this.eventT -= dt;
        if (this.eventT <= 0) {
          this.eventT = 35 + Math.random() * 30;
          const zone = L.zoneAt(g.player.pos.x, g.player.pos.z).name;
          const r = Math.random();
          if (zone === 'Living room' && !this.pass) this.passWindow(L, g);
          else if (r < 0.45) {
            const p = g.player.pos;
            const outside = { x: p.x < 10 ? -1.5 : 21.5, y: 1, z: p.z };
            for (let i = 0; i < 6; i++) setTimeout(() => g.audio.play('step_gravel', { pos: { x: outside.x, y: 1, z: outside.z + i * 0.8 }, vol: 1.2 }), i * 650);
          } else if (r < 0.75) {
            g.audio.play('knock', { pos: { x: 17, y: 1.2, z: 14.6 }, n: 3, vol: 1.1 });
          } else g.audio.play('creak', { pos: { x: g.player.pos.x + 3, y: 2.7, z: g.player.pos.z } });
        }
      },
      reachHall(L, g) {
        if (g.flag('house_awake')) return;
        g.setFlag('house_awake');
        L.get('d_bedroom')?.unlock(true);
        g.setObjective('Find a way out of the house.');
        setTimeout(() => {
          if (g.level !== L) return;
          g.ui.thought('That\'s a phone ringing.');
          this.ringing = true; this.ringT = 0; this.rings = 0;
        }, 2500);
      },
      tvOn(L, g) {
        g.ui.thought('The TV\'s on. It wasn\'t on before.');
      },
      onCameraAlert(L, g, cam) {
        // he can't come in, so he does the next best thing
        g.audio.play('knock', { pos: { x: g.player.pos.x < 10 ? -0.5 : 20.5, y: 1.2, z: g.player.pos.z }, n: 4, vol: 1.3 });
        const zn = L.zoneAt(g.player.pos.x, g.player.pos.z);
        for (const l of L.lights) {
          const lz = L.zoneAt(l.position.x, l.position.z);
          if (lz === zn) { l.intensity = 0; if (l.userData.bulb) l.userData.bulb.visible = false; setTimeout(() => { l.intensity = l.userData.base; if (l.userData.bulb) l.userData.bulb.visible = true; }, 9000); }
        }
        g.audio.play('clunk', { vol: 0.6 });
      },
      actions: {
        openVent(L, g) {
          if (!g.inventory.has('screwdriver')) { g.ui.thought('It\'s screwed in. I can\'t turn the screws with my fingers.'); return; }
          const pos = L.get('p_vent').obj.position;
          g.audio.play('unlock', { pos }); g.audio.play('clunk', { pos, vol: 0.5 });
          g.emitNoise(pos.x, pos.z, 3, 'vent');
          L.state.solved.push('p_vent');
          this.removeGrate(L);
          g.ui.thought('Got it off. It\'s tight in there, I\'ll have to crawl.');
          g.setObjective('Crawl through the vent (hold C).');
        },
        phone(L, g) {
          if (g.flag('phone_done')) { g.ui.thought('Dial tone. Then nothing.'); return; }
          if (!this.ringing && !g.flag('house_awake')) { g.ui.thought('No dial tone.'); return; }
          this.ringing = false;
          g.setFlag('phone_done');
          g.audio.play('clunk', { vol: 0.4 });
          g.voice.sayLines([
            { text: 'Morning.', who: 'voss', channel: 'radio' },
            { text: 'You took the vent. The last one took four days to find it.', who: 'voss', channel: 'radio' },
            { text: 'Don\'t bother looking for me in there. I\'m not in the house.', who: 'voss', channel: 'radio' },
            { text: 'I\'m outside. I can see every room from here.', who: 'voss', channel: 'radio' },
            { text: 'Take your time.', who: 'voss', channel: 'radio' },
          ]).then(() => { g.ui.thought('He hung up.'); g.setObjective('Find a way out of the house.'); });
        },
        gotPadlockKey(L, g) { g.ui.thought('Small key. The tag says CELLAR.'); },
        basementUnlocked(L, g) { g.ui.thought('The chain drops off.'); },
        gotDeadbolt(L, g) {
          g.ui.thought('The deadbolt key. Just sitting on the bench.');
          g.setObjective(g.flag('front_keypad') ? 'Unlock the front door.' : 'Got the key. Now the code for the keypad.');
        },
        keypadSolved(L, g) {
          g.ui.thought('Green light.');
          g.setObjective(g.inventory.has('key_deadbolt') ? 'Unlock the front door.' : 'The code worked. Now the deadbolt key.');
        },
        async frontOpened(L, g) {
          g.ui.thought('Cold air.');
          await new Promise((r) => setTimeout(r, 900));
          g.levels.goto('courtyard');
        },
      },
    },
  };
}
