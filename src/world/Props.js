import * as THREE from 'three';
import { surfaceMaterial, textTexture } from './Textures.js';

// Procedural furniture / set-dressing models built from primitives.
// Every builder returns a Group whose origin is on the floor, front facing +Z.

const mats = new Map();
export function M(color, rough = 0.85, metal = 0, emissive = 0x000000, ei = 1) {
  const k = [color, rough, metal, emissive, ei].join('|');
  if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei });
  m.userData.shared = true;
  mats.set(k, m);
  return m;
}
const geoBox = new Map();
function boxGeo(w, h, d) {
  const k = `${w}|${h}|${d}`;
  if (!geoBox.has(k)) { const g = new THREE.BoxGeometry(w, h, d); geoBox.set(k, g); }
  return geoBox.get(k);
}
export function box(g, w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(boxGeo(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
export function cyl(g, rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
function sph(g, r, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
  m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
}

const WOOD = () => surfaceMaterial('wood_dark', { bump: 0.3 });
const FABRIC = () => surfaceMaterial('fabric', { bump: 0.4 });
const METAL = () => M(0x6c7173, 0.5, 0.6);
const RUST = () => surfaceMaterial('rust', { metalness: 0.4, roughness: 0.8 });

export const PROPS = {
  bed(g) {
    const w = WOOD();
    box(g, 1.1, 0.35, 2.0, w, 0, 0, 0);
    box(g, 1.0, 0.18, 1.9, M(0xb9b2a2), 0, 0.35, 0);
    box(g, 1.02, 0.08, 1.3, FABRIC(), 0, 0.5, 0.3);
    box(g, 0.6, 0.12, 0.35, M(0xd5cfc0), 0, 0.53, -0.7);
    box(g, 1.1, 0.9, 0.08, w, 0, 0, -1.0);
    // gap under the bed (legs)
    g.children[0].scale.y = 0.4; g.children[0].position.y = 0.28;
    for (const [x, z] of [[-0.5, -0.95], [0.5, -0.95], [-0.5, 0.95], [0.5, 0.95]]) box(g, 0.08, 0.22, 0.08, w, x, 0, z);
  },
  wardrobe(g) {
    const w = WOOD();
    box(g, 1.2, 2.1, 0.6, w, 0, 0, 0);
    box(g, 0.58, 1.9, 0.03, M(0x2c1d12), -0.3, 0.1, 0.31);
    box(g, 0.58, 1.9, 0.03, M(0x2c1d12), 0.3, 0.1, 0.31);
    box(g, 0.03, 0.15, 0.04, M(0xb39a5c, 0.4, 0.7), -0.04, 1.0, 0.34);
    box(g, 0.03, 0.15, 0.04, M(0xb39a5c, 0.4, 0.7), 0.04, 1.0, 0.34);
    for (let i = 0; i < 6; i++) box(g, 0.5, 0.012, 0.02, M(0x140c06), -0.3, 1.25 + i * 0.07, 0.33);
  },
  locker(g) {
    const m = M(0x4c5a5e, 0.6, 0.5);
    box(g, 0.6, 2.0, 0.55, m, 0, 0, 0);
    for (let i = 0; i < 5; i++) box(g, 0.4, 0.02, 0.02, M(0x101010), 0, 1.5 + i * 0.06, 0.28);
    box(g, 0.04, 0.12, 0.04, M(0x999999, 0.3, 0.8), 0.22, 1.0, 0.29);
  },
  dresser(g) {
    const w = WOOD();
    box(g, 1.1, 0.9, 0.5, w, 0, 0, 0);
    for (let i = 0; i < 3; i++) {
      box(g, 1.0, 0.24, 0.02, M(0x2c1d12), 0, 0.08 + i * 0.27, 0.26);
      box(g, 0.12, 0.03, 0.03, M(0xb39a5c, 0.4, 0.7), 0, 0.2 + i * 0.27, 0.28);
    }
  },
  nightstand(g) {
    const w = WOOD();
    box(g, 0.5, 0.55, 0.45, w, 0, 0, 0);
    box(g, 0.44, 0.18, 0.02, M(0x2c1d12), 0, 0.3, 0.23);
    box(g, 0.08, 0.02, 0.03, M(0xb39a5c, 0.4, 0.7), 0, 0.38, 0.25);
    cyl(g, 0.05, 0.08, 0.04, M(0x333333), 0, 0.55, 0);
    cyl(g, 0.012, 0.012, 0.25, M(0x777766, 0.5, 0.6), 0, 0.59, 0);
    cyl(g, 0.09, 0.14, 0.15, M(0xcfc2a0, 0.9, 0, 0x553a10, 0.6), 0, 0.82, 0);
  },
  toychest(g) {
    box(g, 0.9, 0.5, 0.5, M(0x5b3b2b), 0, 0, 0);
    box(g, 0.92, 0.06, 0.52, M(0x6d4a36), 0, 0.5, 0);
    box(g, 0.9, 0.08, 0.02, M(0x8a2f2a), 0, 0.2, 0.26);
    sph(g, 0.09, M(0x9b2d2d, 0.5), 0.25, 0.65, 0.05);
  },
  desk(g) {
    const w = WOOD();
    box(g, 1.3, 0.05, 0.65, w, 0, 0.72, 0);
    box(g, 0.05, 0.72, 0.6, w, -0.62, 0, 0);
    box(g, 0.4, 0.72, 0.6, w, 0.45, 0, 0);
    box(g, 0.36, 0.2, 0.02, M(0x2c1d12), 0.45, 0.45, 0.31);
  },
  chair(g) {
    const w = WOOD();
    box(g, 0.45, 0.05, 0.45, w, 0, 0.45, 0);
    for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) box(g, 0.04, 0.45, 0.04, w, x, 0, z);
    box(g, 0.45, 0.5, 0.04, w, 0, 0.5, -0.21);
  },
  table(g) {
    const w = WOOD();
    box(g, 1.6, 0.06, 0.95, w, 0, 0.74, 0);
    for (const [x, z] of [[-0.72, -0.4], [0.72, -0.4], [-0.72, 0.4], [0.72, 0.4]]) box(g, 0.07, 0.74, 0.07, w, x, 0, z);
    box(g, 1.7, 0.02, 1.0, M(0x8a7f6a, 0.95), 0, 0.8, 0).receiveShadow = true;
  },
  sofa(g) {
    const f = M(0x4b3a35, 0.95);
    box(g, 2.0, 0.42, 0.85, f, 0, 0.08, 0);
    box(g, 2.0, 0.5, 0.2, f, 0, 0.45, -0.33);
    box(g, 0.2, 0.25, 0.85, f, -0.95, 0.45, 0);
    box(g, 0.2, 0.25, 0.85, f, 0.95, 0.45, 0);
    box(g, 2.0, 0.08, 0.85, M(0x1a1310), 0, 0, 0);
  },
  armchair(g) {
    const f = M(0x5a4a33, 0.95);
    box(g, 0.85, 0.42, 0.8, f, 0, 0.08, 0);
    box(g, 0.85, 0.6, 0.18, f, 0, 0.45, -0.32);
    box(g, 0.15, 0.25, 0.8, f, -0.38, 0.45, 0);
    box(g, 0.15, 0.25, 0.8, f, 0.38, 0.45, 0);
  },
  tv(g) {
    box(g, 0.9, 0.5, 0.45, WOOD(), 0, 0, 0);
    box(g, 0.7, 0.55, 0.5, M(0x2a2622, 0.6), 0, 0.5, 0);
    const screen = box(g, 0.56, 0.42, 0.02, M(0x9aa7a8, 0.3, 0, 0x8899aa, 0.8), 0, 0.56, 0.25);
    screen.userData.screen = true;
  },
  bookshelf(g) {
    const w = WOOD();
    box(g, 1.1, 2.0, 0.35, w, 0, 0, 0);
    const cols = [0x5b2620, 0x2d3d4a, 0x46512c, 0x6b5a3a, 0x2a2a2a, 0x7a6a50];
    for (let s = 0; s < 4; s++) {
      box(g, 1.0, 0.02, 0.3, M(0x1b120b), 0, 0.15 + s * 0.48, 0.03);
      let x = -0.46;
      while (x < 0.44) {
        const bw = 0.04 + Math.random() * 0.05, bh = 0.26 + Math.random() * 0.14;
        box(g, bw, bh, 0.22, M(cols[(Math.random() * cols.length) | 0]), x + bw / 2, 0.17 + s * 0.48, 0.04);
        x += bw + 0.005;
      }
    }
  },
  clock(g) {
    const w = WOOD();
    box(g, 0.5, 2.0, 0.3, w, 0, 0, 0);
    cyl(g, 0.18, 0.18, 0.02, M(0xd8cfb0, 0.5), 0, 1.6, 0.16).rotation.x = Math.PI / 2;
    const hand = box(g, 0.01, 0.13, 0.01, M(0x111111), 0, 1.6, 0.18);
    hand.rotation.z = 2.2;
    box(g, 0.02, 0.4, 0.02, M(0xb39a5c, 0.3, 0.8), 0, 0.8, 0.12);
  },
  lamp(g) {
    cyl(g, 0.15, 0.18, 0.04, M(0x222222), 0, 0, 0);
    cyl(g, 0.015, 0.015, 1.5, M(0x6a5a3a, 0.4, 0.7), 0, 0.04, 0);
    cyl(g, 0.16, 0.26, 0.3, M(0xd9c79a, 0.9, 0, 0x6a4a18, 0.7), 0, 1.45, 0);
  },
  counter(g) {
    box(g, 1.6, 0.88, 0.6, M(0x6c5f4a), 0, 0, 0);
    box(g, 1.62, 0.05, 0.64, M(0xa8a08d, 0.5), 0, 0.88, 0);
    for (let i = 0; i < 3; i++) {
      box(g, 0.48, 0.2, 0.02, M(0x4d4233), -0.53 + i * 0.53, 0.62, 0.31);
      box(g, 0.48, 0.45, 0.02, M(0x4d4233), -0.53 + i * 0.53, 0.1, 0.31);
      box(g, 0.1, 0.02, 0.02, M(0x999999, 0.3, 0.8), -0.53 + i * 0.53, 0.75, 0.33);
    }
  },
  fridge(g) {
    box(g, 0.75, 1.8, 0.7, M(0xbdb7a6, 0.5, 0.1), 0, 0, 0);
    box(g, 0.7, 0.01, 0.02, M(0x333333), 0, 1.15, 0.36);
    box(g, 0.03, 0.4, 0.04, M(0x999999, 0.3, 0.8), 0.3, 1.25, 0.37);
  },
  stove(g) {
    box(g, 0.75, 0.88, 0.62, M(0xd2ccbd, 0.5), 0, 0, 0);
    for (const [x, z] of [[-0.17, -0.12], [0.17, -0.12], [-0.17, 0.14], [0.17, 0.14]]) cyl(g, 0.1, 0.1, 0.02, M(0x1a1a1a), x, 0.88, z);
    box(g, 0.6, 0.4, 0.02, M(0x1a1a1a, 0.3), 0, 0.2, 0.31);
  },
  toilet(g) {
    const p = M(0xd8d4c8, 0.3);
    cyl(g, 0.17, 0.2, 0.4, p, 0, 0, 0.05);
    cyl(g, 0.22, 0.2, 0.06, p, 0, 0.4, 0.08);
    box(g, 0.45, 0.4, 0.2, p, 0, 0.4, -0.22);
  },
  bathtub(g) {
    const p = M(0xd8d4c8, 0.35);
    box(g, 0.8, 0.55, 1.7, p, 0, 0, 0);
    box(g, 0.66, 0.1, 1.56, M(0x5f6a6a, 0.3), 0, 0.47, 0);
    // shower curtain
    const c = box(g, 0.02, 1.7, 1.6, M(0x8e9a8c, 0.9), 0.4, 0.55, 0);
    c.material = new THREE.MeshStandardMaterial({ color: 0x8e9a8c, transparent: true, opacity: 0.82, side: THREE.DoubleSide, roughness: 0.9 });
    cyl(g, 0.01, 0.01, 1.7, METAL(), 0.4, 2.25, -0.85).rotation.x = Math.PI / 2;
  },
  sink(g) {
    const p = M(0xd8d4c8, 0.3);
    cyl(g, 0.08, 0.1, 0.8, p, 0, 0, 0);
    box(g, 0.55, 0.15, 0.42, p, 0, 0.8, 0);
    box(g, 0.5, 0.6, 0.12, M(0x7a7f78, 0.3, 0.2), 0, 1.25, -0.16);
    box(g, 0.44, 0.5, 0.01, M(0x9fb0b5, 0.05, 0.9), 0, 1.3, -0.09);
  },
  kitchen_sink(g) {
    PROPS.counter(g);
    box(g, 0.6, 0.02, 0.4, M(0x777b7c, 0.2, 0.8), 0, 0.92, 0);
  },
  shelf(g) {
    const m = M(0x55524a, 0.7, 0.4);
    for (const x of [-0.58, 0.58]) for (const z of [-0.18, 0.18]) box(g, 0.04, 1.9, 0.04, m, x, 0, z);
    for (let i = 0; i < 4; i++) {
      box(g, 1.2, 0.03, 0.42, m, 0, 0.2 + i * 0.55, 0);
      if (Math.random() < 0.8) box(g, 0.3 + Math.random() * 0.3, 0.25, 0.3, M(0x7d6a4c), -0.3 + Math.random() * 0.5, 0.23 + i * 0.55, 0);
      if (Math.random() < 0.6) cyl(g, 0.08, 0.08, 0.22, M(0x3d4a3f), 0.35, 0.23 + i * 0.55, 0);
    }
  },
  crate(g) {
    const w = M(0x6d5a3c, 0.9);
    box(g, 0.9, 0.8, 0.9, w, 0, 0, 0);
    for (const y of [0.05, 0.7]) box(g, 0.92, 0.08, 0.92, M(0x4a3a24), 0, y, 0);
  },
  boxes(g) {
    box(g, 0.6, 0.45, 0.5, M(0x8a7350), -0.2, 0, 0, 0.2);
    box(g, 0.5, 0.4, 0.45, M(0x7c6747), 0.25, 0, 0.1, -0.3);
    box(g, 0.45, 0.35, 0.4, M(0x93805a), -0.1, 0.45, 0.05, 0.5);
  },
  barrel(g) {
    cyl(g, 0.3, 0.3, 0.9, M(0x2e4636, 0.6, 0.5), 0, 0, 0, 16);
    for (const y of [0.15, 0.7]) cyl(g, 0.31, 0.31, 0.04, M(0x1b1b1b, 0.5, 0.6), 0, y, 0, 16);
  },
  workbench(g) {
    const w = WOOD();
    box(g, 1.8, 0.08, 0.75, w, 0, 0.85, 0);
    for (const [x, z] of [[-0.82, -0.3], [0.82, -0.3], [-0.82, 0.3], [0.82, 0.3]]) box(g, 0.08, 0.85, 0.08, w, x, 0, z);
    box(g, 1.8, 1.0, 0.04, M(0x6d5c40), 0, 0.93, -0.36);
    box(g, 0.3, 0.12, 0.2, M(0x8a2a1a, 0.6, 0.3), -0.5, 0.93, 0);
    box(g, 0.05, 0.02, 0.3, METAL(), 0.4, 0.93, 0.1);
  },
  boiler(g) {
    cyl(g, 0.55, 0.55, 1.9, RUST(), 0, 0, 0, 18);
    cyl(g, 0.1, 0.1, 1.2, RUST(), 0.2, 1.9, 0);
    box(g, 0.3, 0.3, 0.05, M(0x111111, 0.4, 0, 0xff5a1a, 1.4), 0, 0.3, 0.55);
  },
  filing(g) {
    const m = M(0x5a5f57, 0.6, 0.4);
    box(g, 0.5, 1.3, 0.6, m, 0, 0, 0);
    for (let i = 0; i < 4; i++) { box(g, 0.44, 0.28, 0.02, M(0x494d46, 0.6, 0.4), 0, 0.05 + i * 0.32, 0.31); box(g, 0.12, 0.03, 0.03, M(0xaaaaaa, 0.3, 0.8), 0, 0.25 + i * 0.32, 0.33); }
  },
  monitor_station(g) {
    const w = M(0x3a3832, 0.7, 0.2);
    box(g, 1.5, 0.75, 0.7, w, 0, 0, 0);
    for (const [x, y] of [[-0.42, 0.78], [0.42, 0.78], [0, 1.25]]) {
      box(g, 0.75, 0.5, 0.45, M(0x26241f, 0.6), x, y, -0.05);
      const s = box(g, 0.6, 0.4, 0.02, M(0x203324, 0.3, 0, 0x3a7050, 0.9), x, y + 0.05, 0.18);
      s.userData.screen = true;
    }
    box(g, 0.5, 0.03, 0.18, M(0x1a1a1a), 0, 0.75, 0.22);
  },
  console(g) {
    box(g, 1.4, 1.0, 0.7, M(0x2f3436, 0.5, 0.5), 0, 0, 0);
    const top = box(g, 1.4, 0.05, 0.75, M(0x1d2224, 0.5, 0.5), 0, 1.0, 0.05);
    top.rotation.x = -0.3;
    for (let i = 0; i < 8; i++) box(g, 0.06, 0.03, 0.06, M(0x111111, 0.5, 0, [0xff3322, 0x33ff66, 0xffcc33][i % 3], 1.5), -0.5 + i * 0.14, 1.06, 0.12);
    const s = box(g, 1.0, 0.5, 0.04, M(0x0a1a12, 0.3, 0, 0x2a8a5a, 0.9), 0, 1.15, -0.25);
    s.userData.screen = true;
  },
  breaker_panel(g) {
    box(g, 1.0, 1.2, 0.15, M(0x4c524d, 0.6, 0.5), 0, 0.9, 0);
    for (let i = 0; i < 6; i++) box(g, 0.08, 0.2, 0.05, M(0x222222), -0.38 + i * 0.15, 1.35, 0.09);
    box(g, 0.9, 0.12, 0.02, M(0xc9a25a), 0, 1.85, 0.08);
  },
  junction_box(g) {
    box(g, 0.8, 0.8, 0.18, M(0x50564f, 0.6, 0.5), 0, 1.0, 0);
    box(g, 0.25, 0.25, 0.02, M(0xd4b030), 0, 1.6, 0.1);
    cyl(g, 0.04, 0.04, 1.0, M(0x222222), -0.3, 0, -0.05);
  },
  keypad(g) {
    box(g, 0.16, 0.24, 0.05, M(0x2a2a28, 0.5, 0.4), 0, 1.25, 0);
    box(g, 0.12, 0.05, 0.01, M(0x0b200f, 0.3, 0, 0x33ff66, 1.3), 0, 1.42, 0.03);
  },
  card_reader(g) {
    box(g, 0.14, 0.22, 0.05, M(0x2a2a28, 0.5, 0.4), 0, 1.25, 0);
    box(g, 0.04, 0.04, 0.01, M(0x220000, 0.3, 0, 0xff2222, 2), 0, 1.42, 0.03).userData.led = true;
  },
  lever(g) {
    box(g, 0.35, 0.5, 0.12, M(0x3d403c, 0.6, 0.5), 0, 0.9, 0);
    const arm = new THREE.Group(); arm.position.set(0, 1.15, 0.08);
    box(arm, 0.05, 0.4, 0.05, M(0x8a2a1a, 0.5, 0.4), 0, 0, 0);
    sph(arm, 0.05, M(0x111111), 0, 0.42, 0);
    arm.rotation.x = 0.6; arm.name = 'arm';
    g.add(arm);
  },
  valve_socket(g) {
    cyl(g, 0.18, 0.18, 1.2, RUST(), 0, 0, 0);
    const c = cyl(g, 0.06, 0.06, 0.25, METAL(), 0, 1.0, 0.15);
    c.rotation.x = Math.PI / 2;
  },
  plate(g, opts = {}) {
    const p = box(g, 1.1, 0.06, 1.1, M(opts.trap ? 0x4a3d30 : 0x52575a, 0.6, 0.5), 0, 0, 0);
    p.name = 'pad';
    if (opts.symbol) {
      const t = textTexture(opts.symbol, { w: 128, h: 128, bg: null, fg: '#d9c9a0', font: 'bold 90px Georgia' });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9 }));
      s.rotation.x = -Math.PI / 2; s.position.y = 0.065; g.add(s);
    }
  },
  tree_dead(g) {
    const bark = M(0x2d241b, 1);
    cyl(g, 0.22, 0.35, 3.5, bark, 0, 0, 0, 8);
    const rnd = (a) => (Math.random() - 0.5) * a;
    for (let i = 0; i < 6; i++) {
      const b = cyl(g, 0.04, 0.12, 2.2, bark, 0, 0, 0, 6);
      b.position.set(rnd(0.3), 2.5 + i * 0.25, rnd(0.3));
      b.rotation.set(rnd(2.2), Math.random() * 6, rnd(2.2) + (i % 2 ? 0.8 : -0.8));
    }
  },
  stall(g) {
    const w = M(0x5a4630, 0.9);
    box(g, 2.0, 0.95, 0.7, w, 0, 0, 0.4);
    box(g, 2.0, 0.05, 0.8, M(0x7a6448), 0, 0.95, 0.4);
    for (const x of [-0.95, 0.95]) box(g, 0.08, 2.4, 0.08, w, x, 0, 0.75);
    const awn = box(g, 2.2, 0.05, 1.2, M(0x6a2a22, 0.95), 0, 2.4, 0.3);
    awn.rotation.x = 0.25;
  },
  gurney(g) {
    const m = M(0x9aa0a0, 0.4, 0.7);
    box(g, 0.7, 0.08, 1.9, m, 0, 0.8, 0);
    box(g, 0.66, 0.1, 1.86, M(0x6f7f7a, 0.8), 0, 0.88, 0);
    for (const [x, z] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) box(g, 0.04, 0.8, 0.04, m, x, 0, z);
    box(g, 0.05, 0.05, 1.7, M(0x3a2a1a), -0.3, 0.98, 0); // straps
  },
  generator(g) {
    box(g, 1.6, 1.2, 1.0, M(0x4a5a3a, 0.6, 0.5), 0, 0, 0);
    cyl(g, 0.15, 0.15, 0.8, RUST(), 0.5, 1.2, 0.2);
    box(g, 0.5, 0.3, 0.05, M(0x111111, 0.3, 0, 0xffaa22, 1), -0.3, 0.7, 0.51);
  },
  coat_rack(g) {
    cyl(g, 0.02, 0.02, 1.8, WOOD(), 0, 0, 0);
    cyl(g, 0.18, 0.22, 0.04, WOOD(), 0, 0, 0);
    box(g, 0.4, 0.8, 0.12, M(0x2a2420, 0.95), 0.08, 0.95, 0.08, 0.4);
  },
  rug(g) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), surfaceMaterial('carpet', { bump: 0.2 }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.01; r.receiveShadow = true; g.add(r);
  },
  picture(g, opts = {}) {
    box(g, 0.6, 0.45, 0.04, M(0x3a2a18), 0, 1.4, 0);
    const t = textTexture(opts.text || ' ', { w: 128, h: 96, bg: opts.bg || '#4a4436', fg: '#1a1612', font: '40px Georgia' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
    p.position.set(0, 1.625, 0.025); g.add(p);
  },
  calendar(g) {
    const t = textTexture(['NOVEMBER', '1  2  (3)  4', '5  6  7  8  9'], { w: 256, h: 320, bg: '#d8d0bc', fg: '#2a2218', font: 'bold 30px Georgia' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    p.position.set(0, 1.5, 0.01); g.add(p);
  },
  paper(g) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), M(0xd8d0bc, 0.9, 0, 0x3a3428, 0.5));
    p.rotation.x = -Math.PI / 2; p.rotation.z = Math.random() - 0.5; p.position.y = 0.005; g.add(p);
  },
  wall_note(g) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), M(0xd8d0bc, 0.9, 0, 0x3a3428, 0.6));
    p.position.set(0, 1.45, 0.01); p.rotation.z = (Math.random() - 0.5) * 0.2; g.add(p);
  },
  recorder(g) {
    box(g, 0.3, 0.09, 0.2, M(0x2a2622, 0.5, 0.3), 0, 0, 0);
    for (const x of [-0.07, 0.07]) cyl(g, 0.045, 0.045, 0.01, M(0x111111), x, 0.09, 0);
    box(g, 0.03, 0.02, 0.03, M(0x330000, 0.3, 0, 0xff2200, 1.5), 0.12, 0.09, 0.08);
  },
  vent_grate(g, o = {}) {
    const m = M(0x8a8a80, 0.5, 0.6);
    const fr = new THREE.Group(); fr.name = 'grate';
    const W = o.w || 1.5;
    box(fr, W, 0.85, 0.03, M(0x2a2a28, 0.6, 0.6), 0, 0, 0);
    for (let i = 0; i < 8; i++) box(fr, W - 0.06, 0.04, 0.05, m, 0, 0.06 + i * 0.1, 0.01);
    fr.position.y = 0.04;
    g.add(fr);
  },
  speaker_pole(g) {
    cyl(g, 0.08, 0.1, 6, M(0x3a3a38, 0.6, 0.6), 0, 0, 0, 8);
    const horn = cyl(g, 0.35, 0.1, 0.6, M(0x5a5a52, 0.5, 0.6), 0, 5.4, 0.25, 12);
    horn.rotation.x = Math.PI / 2 + 0.3;
  },
  floodlight(g) {
    cyl(g, 0.12, 0.16, 9, M(0x3a3a38, 0.6, 0.6), 0, 0, 0, 8);
    box(g, 1.6, 0.1, 0.1, M(0x3a3a38, 0.6, 0.6), 0, 9, 0);
    for (const x of [-0.6, 0, 0.6]) {
      const h = box(g, 0.4, 0.3, 0.25, M(0x222222, 0.5, 0.5), x, 8.7, 0.15);
      const lens = box(g, 0.34, 0.24, 0.02, M(0x333333, 0.2, 0, 0xfff2cc, 0), x, 8.73, 0.28);
      lens.userData.lens = true;
      h.rotation.x = -0.4; lens.rotation.x = -0.4;
    }
  },
  water_tower(g) {
    const m = M(0x4a4a45, 0.7, 0.6);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) cyl(g, 0.18, 0.25, 22, m, x, 0, z, 6);
    cyl(g, 3.5, 3.5, 5, RUST(), 0, 22, 0, 20);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.7, 2, 20), m); cone.position.y = 28; g.add(cone);
    const beacon = sph(g, 0.3, M(0x330000, 0.3, 0, 0xff1111, 3), 0, 29.2, 0);
    beacon.userData.beacon = true;
  },
  smokestack(g) {
    cyl(g, 1.2, 1.8, 30, surfaceMaterial('brick', { repeat: 4 }), 0, 0, 0, 16);
    for (let i = 0; i < 3; i++) cyl(g, 1.3, 1.3, 0.3, M(0x1a1a1a, 0.6, 0.5), 0, 10 + i * 8, 0, 16);
  },
  neon_sign(g) {
    box(g, 0.1, 5, 0.1, M(0x3a3a38, 0.6, 0.6), 0, 0, 0);
    const t = textTexture('OPEN 24H', { w: 512, h: 128, bg: '#050505', fg: '#ff4a6a', font: 'bold 84px Arial' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.2 }));
    p.position.set(0, 5.3, 0.06); p.userData.neon = true; g.add(p);
  },
  pipes(g) {
    const m = RUST();
    for (let i = 0; i < 3; i++) { const p = cyl(g, 0.1 + i * 0.03, 0.1 + i * 0.03, 2.5, m, 0, 0.6 + i * 0.6, -0.1 - i * 0.12, 10); p.rotation.z = Math.PI / 2; p.position.y = 0.6 + i * 0.7; }
  },
  hatch(g) {
    box(g, 1.3, 0.12, 1.3, M(0x3d4240, 0.5, 0.6), 0, 0, 0);
    const lid = box(g, 1.1, 0.06, 1.1, M(0x5a6260, 0.5, 0.6), 0, 0.12, 0);
    lid.name = 'lid';
    cyl(g, 0.15, 0.15, 0.04, M(0x8a2a1a, 0.5, 0.5), 0, 0.18, 0);
  },
  elevator(g) {
    box(g, 1.9, 2.6, 0.2, M(0x40464a, 0.4, 0.7), 0, 0, 0);
    box(g, 0.9, 2.3, 0.04, M(0x7a8288, 0.3, 0.8), -0.46, 0, 0.11).name = 'doorL';
    box(g, 0.9, 2.3, 0.04, M(0x7a8288, 0.3, 0.8), 0.46, 0, 0.11).name = 'doorR';
    box(g, 0.3, 0.12, 0.03, M(0x111111, 0.3, 0, 0xffaa33, 1.5), 0, 2.4, 0.12);
  },
  staffdoor(g) {
    box(g, 1.2, 2.3, 0.12, M(0x3b3f3c, 0.5, 0.6), 0, 0, 0);
    box(g, 0.3, 0.06, 0.02, M(0x8a8a80, 0.4, 0.6), 0, 1.6, 0.07);
    box(g, 1.3, 0.1, 0.14, M(0x1a1a1a), 0, 2.3, 0);
  },
  cell_bars(g) {
    const m = M(0x4a4e4c, 0.5, 0.8);
    for (let i = 0; i < 9; i++) cyl(g, 0.025, 0.025, 2.4, m, -0.8 + i * 0.2, 0, 0, 6);
    box(g, 1.8, 0.08, 0.06, m, 0, 1.1, 0);
  },
  cot(g) {
    const m = M(0x5a5f57, 0.6, 0.4);
    box(g, 0.8, 0.06, 1.9, m, 0, 0.4, 0);
    box(g, 0.75, 0.1, 1.85, M(0x7a7462, 0.95), 0, 0.46, 0);
    for (const [x, z] of [[-0.36, -0.9], [0.36, -0.9], [-0.36, 0.9], [0.36, 0.9]]) box(g, 0.04, 0.4, 0.04, m, x, 0, z);
  },
  intercom(g) {
    box(g, 0.25, 0.35, 0.06, M(0x3a3a36, 0.5, 0.5), 0, 1.35, 0);
    for (let i = 0; i < 4; i++) box(g, 0.16, 0.015, 0.01, M(0x111111), 0, 1.45 + i * 0.03, 0.035);
    box(g, 0.05, 0.05, 0.02, M(0x220000, 0.3, 0, 0xff3322, 1.5), 0, 1.3, 0.035);
  },
  tripwire(g) {
    const m = M(0x9a9a90, 0.3, 0.9);
    for (let i = 0; i < 4; i++) cyl(g, 0.04, 0.04, 0.12, m, -0.5 + (i % 2) * 0.08, 0, -0.45 + i * 0.3);
    const wire = box(g, 1.4, 0.005, 0.005, M(0xdddddd, 0.2, 0.9, 0x222222, 1), 0, 0.12, 0);
    wire.rotation.y = Math.PI / 2;
  },
  steam_vent(g) {
    box(g, 1.2, 0.1, 1.2, surfaceMaterial('grate'), 0, 0, 0);
    cyl(g, 0.15, 0.15, 2.4, RUST(), 0.8, 0, 0.8);
  },
  loose_panel(g) {
    const p = box(g, 1.9, 2.4, 0.08, surfaceMaterial('concrete', { bump: 1 }), 0, 0, 0);
    p.rotation.z = 0.012;
    box(g, 1.9, 0.02, 0.1, M(0x0a0a0a), 0, 2.4, 0);
    box(g, 0.02, 2.4, 0.1, M(0x0a0a0a), 0.95, 0, 0);
  },
  crank(g) {
    cyl(g, 0.03, 0.03, 0.4, METAL(), 0, 0, 0);
    box(g, 0.3, 0.04, 0.04, METAL(), 0.15, 0.4, 0);
  },
};


// ---- set dressing ---------------------------------------------------------
const PAINT = (c) => M(c, 0.75);
Object.assign(PROPS, {
  // window set into a wall: frame, sash bars, glass with night beyond, curtains, optional boards
  window(g, o = {}) {
    const w = o.w || 1.1, h = o.h || 1.3, sill = o.sill ?? 0.9;
    const fr = PAINT(0xcfc7b3);
    const night = new THREE.MeshStandardMaterial({ color: 0x0b1424, emissive: o.lit ? 0x2a3a58 : 0x0e1830, emissiveIntensity: o.lit ? 1.4 : 1, roughness: 0.15, metalness: 0.2 });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), night); glass.position.set(0, sill + h / 2, 0.008); g.add(glass);
    glass.userData.windowGlass = true;
    box(g, w + 0.16, 0.06, 0.16, fr, 0, sill - 0.06, 0.03);
    box(g, w + 0.12, 0.06, 0.06, fr, 0, sill + h, 0.03);
    box(g, 0.06, h, 0.06, fr, -w / 2 - 0.03, sill, 0.03); box(g, 0.06, h, 0.06, fr, w / 2 + 0.03, sill, 0.03);
    box(g, w, 0.035, 0.035, fr, 0, sill + h / 2, 0.03); box(g, 0.035, h, 0.035, fr, 0, sill, 0.03);
    if (o.boards) { const bw = M(0x5a4530, 0.95); for (let i = 0; i < 3; i++) { const b = box(g, w + 0.3, 0.14, 0.03, bw, 0, sill + 0.25 + i * 0.42, 0.06); b.rotation.z = (i - 1) * 0.12 + (Math.random() - 0.5) * 0.08; } }
    if (o.curtains !== false) {
      const cm = new THREE.MeshStandardMaterial({ color: o.curtainColor || 0x5a2a24, roughness: 1, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) {
        const geo = new THREE.PlaneGeometry(0.45, h + 0.5, 8, 1);
        const pa = geo.attributes.position;
        for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 28) * 0.03);
        geo.computeVertexNormals();
        const c = new THREE.Mesh(geo, cm); c.position.set(sd * (w / 2 + 0.12), sill + h / 2 + 0.05, 0.09); c.castShadow = true; g.add(c);
      }
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, w + 0.8, 6), M(0x3a3020, 0.4, 0.7)); rod.rotation.z = Math.PI / 2; rod.position.set(0, sill + h + 0.3, 0.1); g.add(rod);
    }
  },
  radiator(g) {
    const m = M(0xbab3a2, 0.55, 0.3);
    for (let i = 0; i < 10; i++) box(g, 0.05, 0.6, 0.1, m, -0.27 + i * 0.06, 0.12, 0);
    box(g, 0.64, 0.04, 0.06, m, 0, 0.1, 0); box(g, 0.64, 0.04, 0.06, m, 0, 0.7, 0);
    cyl(g, 0.015, 0.015, 0.12, M(0x8a8070, 0.4, 0.8), -0.34, 0, 0);
  },
  plant(g) {
    cyl(g, 0.14, 0.11, 0.28, M(0x7a4a32, 0.8), 0, 0, 0, 12);
    cyl(g, 0.13, 0.13, 0.02, M(0x2a1e14, 1), 0, 0.26, 0, 12);
    const stem = M(0x4a4028, 1);
    for (let i = 0; i < 6; i++) { const st = cyl(g, 0.006, 0.01, 0.5 + Math.random() * 0.3, stem, 0, 0.27, 0, 4); st.rotation.set((Math.random() - 0.5) * 0.9, 0, (Math.random() - 0.5) * 0.9); }
    for (let i = 0; i < 5; i++) { const l = box(g, 0.08, 0.005, 0.04, M(0x5a4a2a, 1), (Math.random() - 0.5) * 0.2, 0.27, (Math.random() - 0.5) * 0.2); l.rotation.y = Math.random() * 3; }
  },
  side_table(g) {
    const w = WOOD();
    box(g, 0.5, 0.04, 0.4, w, 0, 0.6, 0);
    for (const [x, z] of [[-0.21, -0.16], [0.21, -0.16], [-0.21, 0.16], [0.21, 0.16]]) box(g, 0.035, 0.6, 0.035, w, x, 0, z);
    box(g, 0.44, 0.02, 0.34, w, 0, 0.18, 0);
  },
  coffee_table(g) {
    const w = WOOD();
    box(g, 1.1, 0.05, 0.6, w, 0, 0.4, 0);
    for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) box(g, 0.05, 0.4, 0.05, w, x, 0, z);
    box(g, 0.25, 0.02, 0.18, M(0xb8ae94, 0.9), -0.25, 0.45, 0.05).rotation.y = 0.3;
    cyl(g, 0.04, 0.035, 0.09, M(0xd8d2c4, 0.4), 0.3, 0.45, -0.1, 10);
  },
  place_setting(g) {
    const pl = M(0xe2ddd0, 0.3);
    cyl(g, 0.13, 0.11, 0.015, pl, 0, 0, 0, 18);
    box(g, 0.015, 0.004, 0.18, M(0xaaa8a0, 0.3, 0.9), 0.17, 0.005, 0); box(g, 0.015, 0.004, 0.18, M(0xaaa8a0, 0.3, 0.9), -0.17, 0.005, 0);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.12, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    gl.position.set(0.12, 0.06, -0.16); g.add(gl);
  },
  mug(g) { cyl(g, 0.04, 0.038, 0.09, M(o_rand([0xd8d2c4, 0x6a2a24, 0x2a3a4a]), 0.4), 0, 0, 0, 12); },
  bottle(g, o = {}) {
    const m = new THREE.MeshStandardMaterial({ color: o.color || 0x2a4a2a, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.8 });
    cyl(g, 0.035, 0.035, 0.2, m, 0, 0, 0, 10); cyl(g, 0.012, 0.03, 0.08, m, 0, 0.2, 0, 8);
  },
  pot(g) {
    const m = M(0x5a5a58, 0.35, 0.8);
    cyl(g, 0.13, 0.12, 0.14, m, 0, 0, 0, 16);
    box(g, 0.2, 0.02, 0.03, M(0x111111), 0.2, 0.11, 0);
  },
  upper_cabinet(g) {
    const m = M(0x6c5f4a, 0.8);
    box(g, 1.6, 0.7, 0.35, m, 0, 1.5, 0);
    for (let i = 0; i < 3; i++) { box(g, 0.5, 0.64, 0.02, M(0x5a4f3d, 0.8), -0.53 + i * 0.53, 1.53, 0.18); box(g, 0.02, 0.12, 0.03, M(0x999999, 0.3, 0.8), -0.33 + i * 0.53, 1.62, 0.2); }
  },
  washer(g) {
    box(g, 0.6, 0.85, 0.6, M(0xd8d4c8, 0.4, 0.1), 0, 0, 0);
    const d = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 20), M(0x8a8a88, 0.3, 0.7)); d.position.set(0, 0.42, 0.31); g.add(d);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), M(0x1a2228, 0.1, 0.3)); gl.position.set(0, 0.42, 0.305); g.add(gl);
    box(g, 0.56, 0.08, 0.02, M(0xaaa49a, 0.4), 0, 0.74, 0.3);
  },
  teddy(g) {
    const f = M(0x7a5a3a, 1);
    const b = sph(g, 0.09, f, 0, 0.1, 0); b.scale.set(1, 1.15, 0.9);
    sph(g, 0.065, f, 0, 0.24, 0.01);
    for (const x of [-0.05, 0.05]) { sph(g, 0.025, f, x, 0.3, 0); sph(g, 0.035, f, x * 1.6, 0.05, 0.05); sph(g, 0.03, f, x * 2, 0.14, 0.02); }
    sph(g, 0.012, M(0x050505, 0.3), -0.022, 0.25, 0.06); sph(g, 0.012, M(0x050505, 0.3), 0.022, 0.25, 0.06);
    g.rotation.x = -0.2;
  },
  toys(g) {
    const cols = [0x8a2a24, 0x2a4a7a, 0xc9a030, 0x3a6a3a];
    for (let i = 0; i < 6; i++) { const b = box(g, 0.07, 0.07, 0.07, M(cols[i % 4], 0.7), (Math.random() - 0.5) * 0.5, i > 3 ? 0.07 : 0, (Math.random() - 0.5) * 0.4); b.rotation.y = Math.random(); }
    sph(g, 0.08, M(0x9a2a2a, 0.5), 0.3, 0.08, 0.1);
    const car = box(g, 0.16, 0.05, 0.08, M(0x2a4a8a, 0.4, 0.4), -0.3, 0.02, 0.15); car.rotation.y = 0.5;
  },
  book_stack(g) {
    const cols = [0x5b2620, 0x2d3d4a, 0x46512c, 0x6b5a3a, 0x2a2a2a];
    let y = 0;
    for (let i = 0; i < 3 + ((Math.random() * 3) | 0); i++) { const h = 0.03 + Math.random() * 0.03; const b = box(g, 0.2 + Math.random() * 0.06, h, 0.15, M(cols[i % 5], 0.8), 0, y, 0); b.rotation.y = (Math.random() - 0.5) * 0.4; y += h; }
  },
  phone(g) {
    box(g, 0.2, 0.06, 0.16, M(0x2a2622, 0.4), 0, 0, 0);
    const h = box(g, 0.22, 0.04, 0.05, M(0x2a2622, 0.35), 0, 0.07, 0); h.name = 'handset';
    cyl(g, 0.04, 0.04, 0.01, M(0xd8d0bc, 0.5), 0, 0.06, 0.04, 12);
  },
  wall_clock(g) {
    const f = cyl(g, 0.16, 0.16, 0.04, M(0x2a1e14, 0.6), 0, 1.9, 0, 24); f.rotation.x = Math.PI / 2;
    const face = cyl(g, 0.14, 0.14, 0.01, M(0xe0d8c4, 0.6), 0, 1.9, 0.02, 24); face.rotation.x = Math.PI / 2;
    const hh = box(g, 0.01, 0.08, 0.005, M(0x111111), 0, 1.9, 0.03); hh.rotation.z = 1.2; hh.position.y = 1.92;
    const mh = box(g, 0.008, 0.12, 0.005, M(0x111111), 0, 1.9, 0.032); mh.rotation.z = -0.5; mh.position.y = 1.93;
  },
  mirror(g) {
    box(g, 0.6, 0.9, 0.04, M(0x3a2a18, 0.6), 0, 1.1, 0);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0x8a9aa0, roughness: 0.05, metalness: 1 }));
    m.position.set(0, 1.55, 0.025); g.add(m);
  },
  piano(g) {
    const w = M(0x1a120c, 0.35, 0.1);
    box(g, 1.5, 1.25, 0.6, w, 0, 0, 0);
    box(g, 1.5, 0.06, 0.32, w, 0, 0.72, 0.42);
    for (let i = 0; i < 26; i++) box(g, 0.05, 0.02, 0.15, M(0xe8e2d4, 0.4), -0.65 + i * 0.052, 0.72, 0.5);
    for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) box(g, 0.025, 0.03, 0.09, M(0x0a0a0a, 0.3), -0.62 + i * 0.075, 0.74, 0.47);
    box(g, 0.9, 0.06, 0.35, w, 0, 0.45, 0.85);
    for (const x of [-0.4, 0.4]) box(g, 0.05, 0.45, 0.05, w, x, 0, 0.85);
  },
  sideboard(g) {
    const w = WOOD();
    box(g, 1.6, 0.85, 0.45, w, 0, 0.08, 0);
    for (let i = 0; i < 4; i++) box(g, 0.38, 0.6, 0.02, M(0x2c1d12), -0.6 + i * 0.4, 0.18, 0.23);
    for (const x of [-0.75, 0.75]) box(g, 0.05, 0.1, 0.05, w, x, 0, 0);
    cyl(g, 0.07, 0.05, 0.3, M(0x3a5a6a, 0.3, 0.2), -0.4, 0.93, 0, 12);
    box(g, 0.25, 0.32, 0.03, M(0x3a2a18), 0.35, 0.93, -0.1).rotation.x = -0.15;
  },
  laundry(g) {
    cyl(g, 0.24, 0.2, 0.45, M(0x8a7a5a, 0.95), 0, 0, 0, 12);
    for (let i = 0; i < 4; i++) { const c = sph(g, 0.12, M(o_rand([0x6a6a7a, 0xb8b0a0, 0x5a3a3a]), 1), (Math.random() - 0.5) * 0.15, 0.45, (Math.random() - 0.5) * 0.15); c.scale.y = 0.5; }
  },
  mop_bucket(g) {
    cyl(g, 0.15, 0.13, 0.3, M(0x3a5a8a, 0.5), 0, 0, 0, 12);
    const h = cyl(g, 0.012, 0.012, 1.3, WOOD(), 0.05, 0.1, 0, 6); h.rotation.z = 0.25;
  },
  shoe_rack(g) {
    const w = WOOD();
    for (const y of [0.05, 0.3]) box(g, 0.9, 0.03, 0.3, w, 0, y, 0);
    for (const x of [-0.43, 0.43]) box(g, 0.03, 0.35, 0.3, w, x, 0, 0);
    for (let i = 0; i < 6; i++) { const sh = box(g, 0.08, 0.06, 0.2, M(o_rand([0x2a2420, 0x5a2a24, 0x2a3a5a, 0xd8d0c0]), 0.6), -0.35 + i * 0.14, i % 2 ? 0.33 : 0.08, 0); sh.rotation.y = (Math.random() - 0.5) * 0.3; }
  },
  coat_hooks(g) {
    box(g, 0.9, 0.08, 0.03, WOOD(), 0, 1.65, 0);
    const cols = [0x2a2a2a, 0x4a3a2a, 0x3a4a5a];
    for (let i = 0; i < 3; i++) { const c = box(g, 0.32, 0.8, 0.1, M(cols[i], 1), -0.3 + i * 0.3, 0.85, 0.07); c.rotation.z = (Math.random() - 0.5) * 0.1; }
    const kid = box(g, 0.2, 0.45, 0.07, M(0x8a3a2a, 1), 0.42, 1.2, 0.06); kid.rotation.z = 0.06;
  },
  pegboard(g) {
    box(g, 1.6, 0.9, 0.02, M(0x9a8462, 0.9), 0, 1.1, 0);
    const t = M(0x5a5a58, 0.4, 0.8);
    box(g, 0.03, 0.3, 0.02, t, -0.6, 1.3, 0.03); box(g, 0.25, 0.03, 0.02, t, -0.3, 1.6, 0.03); box(g, 0.03, 0.25, 0.02, t, 0.1, 1.25, 0.03);
    const s = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 16, Math.PI), t); s.position.set(0.45, 1.45, 0.03); g.add(s);
    // one empty outline where a knife used to hang
    box(g, 0.05, 0.35, 0.005, M(0x3a2c1c, 1), 0.65, 1.0, 0.012);
  },
  water_heater(g) { cyl(g, 0.3, 0.3, 1.6, M(0xb8b4a8, 0.5, 0.3), 0, 0, 0, 16); cyl(g, 0.04, 0.04, 0.6, M(0x8a6a3a, 0.4, 0.8), 0.15, 1.6, 0); },
  paint_cans(g) { for (let i = 0; i < 4; i++) cyl(g, 0.09, 0.09, 0.2, M(o_rand([0x8a8a88, 0x6a3a2a, 0x3a5a6a]), 0.5, 0.6), (i % 2) * 0.2 - 0.1, i > 1 ? 0.2 : 0, (i % 3) * 0.1, 12); },
  debris(g) {
    const r = Math.random;
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12 + r() * 0.15, 0.1 + r() * 0.15), M(o_rand([0xc8bea4, 0x8a8068, 0x5a5040, 0x2a2620]), 1)); p.rotation.x = -Math.PI / 2; p.rotation.z = r() * 6; p.position.set((r() - 0.5) * 0.9, 0.004 + i * 0.001, (r() - 0.5) * 0.9); p.receiveShadow = true; g.add(p); }
    if (r() < 0.5) { const c = cyl(g, 0.03, 0.03, 0.11, M(0x8a8a80, 0.4, 0.8), (r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6, 10); c.rotation.z = Math.PI / 2; c.position.y = 0.03; }
  },
  towel_rack(g) {
    box(g, 0.6, 0.03, 0.06, M(0x9a9a92, 0.3, 0.8), 0, 1.2, 0.05);
    const t = box(g, 0.45, 0.5, 0.03, M(0x8a9aa8, 1), 0, 0.72, 0.07); t.rotation.z = 0.04;
  },
  ceiling_fan(g) {
    cyl(g, 0.015, 0.015, 0.3, M(0x2a2622, 0.5, 0.5), 0, -0.3, 0);
    cyl(g, 0.1, 0.1, 0.12, M(0x3a3028, 0.5, 0.5), 0, -0.42, 0);
    for (let i = 0; i < 4; i++) { const b = box(g, 0.6, 0.01, 0.13, WOOD(), 0, -0.38, 0); b.rotation.y = i * Math.PI / 2; b.geometry = b.geometry; b.position.set(Math.cos(i * Math.PI / 2) * 0.35, -0.38, -Math.sin(i * Math.PI / 2) * 0.35); }
  },
  pickup_truck(g) {
    const body = M(0x4a2a1e, 0.55, 0.3), dk = M(0x101010, 0.6);
    box(g, 1.9, 0.7, 4.8, body, 0, 0.55, 0);
    box(g, 1.8, 0.65, 1.6, body, 0, 1.25, 0.6);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), M(0x0a1018, 0.1, 0.4)); gl.position.set(0, 1.55, 1.41); gl.rotation.x = -0.25; g.add(gl);
    for (const [x, z] of [[-0.95, 1.5], [0.95, 1.5], [-0.95, -1.5], [0.95, -1.5]]) { const w = cyl(g, 0.38, 0.38, 0.28, dk, x, 0, z, 16); w.rotation.z = Math.PI / 2; w.position.y = 0.38; }
    box(g, 1.7, 0.08, 2.2, M(0x2a1a12, 0.9), 0, 1.15, -1.3);
    for (const x of [-0.6, 0.6]) box(g, 0.25, 0.12, 0.05, M(0x333333, 0.3, 0, 0x000000), x, 0.75, 2.42);
  },
  dumpster(g) {
    const m = M(0x2a4a30, 0.6, 0.5);
    box(g, 2.0, 1.2, 1.2, m, 0, 0.1, 0);
    const lid = box(g, 2.05, 0.06, 1.25, M(0x1a2a1e, 0.5, 0.4), 0, 1.3, -0.05); lid.rotation.x = -0.12;
    for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) { const w = cyl(g, 0.08, 0.08, 0.06, M(0x111111), x, 0, z, 8); w.rotation.z = Math.PI / 2; w.position.y = 0.08; }
  },
  bench(g) {
    const w = M(0x4a3a2a, 0.9), i = M(0x222222, 0.5, 0.7);
    for (let k = 0; k < 4; k++) box(g, 1.8, 0.04, 0.1, w, 0, 0.45, -0.18 + k * 0.12);
    for (let k = 0; k < 2; k++) box(g, 1.8, 0.1, 0.03, w, 0, 0.65 + k * 0.18, -0.26);
    for (const x of [-0.8, 0.8]) box(g, 0.05, 0.45, 0.45, i, x, 0, 0);
  },
  fence(g) {
    const m = M(0x4a4a46, 0.5, 0.8);
    for (let i = 0; i < 5; i++) cyl(g, 0.03, 0.03, 2.0, m, -1 + i * 0.5, 0, 0, 6);
    for (const y of [0.3, 1.0, 1.9]) box(g, 2.0, 0.03, 0.03, m, 0, y, 0);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.9), new THREE.MeshStandardMaterial({ color: 0x5a5a56, transparent: true, opacity: 0.25, side: THREE.DoubleSide, metalness: 0.6 }));
    mesh.position.y = 0.97; g.add(mesh);
  },
  tire_pile(g) { for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 8, 18), M(0x141414, 0.8)); t.rotation.x = Math.PI / 2; t.position.set((i % 2) * 0.15, 0.12 + i * 0.22, 0); t.castShadow = true; g.add(t); } },
});
function o_rand(a) { return a[(Math.random() * a.length) | 0]; }

export function buildProp(name, opts) {
  const g = new THREE.Group();
  const fn = PROPS[name];
  if (fn) fn(g, opts || {});
  g.userData.prop = name;
  return g;
}

// ---- The kidnapper -------------------------------------------------------
export function buildKidnapper() {
  const g = new THREE.Group();
  const coat = M(0x1b1a18, 0.92);
  const dark = M(0x0e0d0c, 0.95);
  const skin = M(0x8a7b6e, 0.7);
  const legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.13, 0.95, 0); legR.position.set(0.13, 0.95, 0);
  box(legL, 0.16, 0.95, 0.18, dark, 0, -0.95, 0);
  box(legR, 0.16, 0.95, 0.18, dark, 0, -0.95, 0);
  box(legL, 0.18, 0.1, 0.3, M(0x050505, 0.4), 0, -0.95, 0.05);
  box(legR, 0.18, 0.1, 0.3, M(0x050505, 0.4), 0, -0.95, 0.05);
  g.add(legL, legR);
  const body = cyl(g, 0.27, 0.4, 1.0, coat, 0, 0.7, 0, 14);
  cyl(g, 0.3, 0.27, 0.35, coat, 0, 1.55, 0, 14);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.position.set(-0.36, 1.82, 0); armR.position.set(0.36, 1.82, 0);
  cyl(armL, 0.07, 0.09, 0.82, coat, 0, -0.82, 0, 8);
  cyl(armR, 0.07, 0.09, 0.82, coat, 0, -0.82, 0, 8);
  sph(armL, 0.06, skin, 0, -0.85, 0);
  sph(armR, 0.06, skin, 0, -0.85, 0);
  g.add(armL, armR);
  cyl(g, 0.07, 0.08, 0.12, skin, 0, 1.88, 0);
  const head = sph(g, 0.15, skin, 0, 2.07, 0);
  head.scale.set(0.9, 1.15, 1);
  const hair = sph(g, 0.155, M(0x2a2622, 0.9), 0, 2.12, -0.02);
  hair.scale.set(0.92, 0.9, 1);
  // glasses glint
  for (const x of [-0.055, 0.055]) {
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 14), M(0x999999, 0.2, 0.9, 0x555555, 0.6));
    l.position.set(x, 2.09, 0.135); g.add(l);
  }
  g.userData.parts = { legL, legR, armL, armR, head, body };
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}

// A shape only visible through security feeds (layer 2).
export function buildSilhouette(sitting = false) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, sitting ? 0.8 : 1.4, 10), m);
  b.position.y = sitting ? 0.85 : 0.9;
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), m);
  h.position.y = sitting ? 1.4 : 1.8;
  g.add(b, h);
  g.traverse((o) => o.layers.set(2));
  return g;
}

// ---- Items (for world pickups & inspection) ------------------------------
export const ITEM_MODELS = {
  key(g, c = 0xb39a5c) {
    const m = M(c, 0.35, 0.85);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), m); g.add(ring);
    const s = box(g, 0.09, 0.012, 0.012, m, 0.075, -0.006, 0); s.position.y = 0;
    box(g, 0.012, 0.025, 0.012, m, 0.1, -0.025, 0).position.y = -0.015;
    box(g, 0.012, 0.02, 0.012, m, 0.08, -0.02, 0).position.y = -0.012;
  },
  flashlight(g) {
    const m = M(0x2a2a2a, 0.5, 0.6);
    const b = cyl(g, 0.025, 0.025, 0.18, m, 0, -0.09, 0); b.rotation.z = Math.PI / 2; b.position.set(0, 0, 0);
    const h = cyl(g, 0.04, 0.03, 0.06, m, 0, -0.03, 0); h.rotation.z = Math.PI / 2; h.position.set(0.11, 0, 0);
    const lens = cyl(g, 0.035, 0.035, 0.005, M(0xeeeedd, 0.1, 0, 0xffffcc, 0.5), 0, 0, 0); lens.rotation.z = Math.PI / 2; lens.position.set(0.142, 0, 0);
  },
  battery(g) {
    cyl(g, 0.017, 0.017, 0.06, M(0xc08a20, 0.4, 0.5), 0, -0.03, 0);
    cyl(g, 0.006, 0.006, 0.006, M(0xcccccc, 0.3, 0.8), 0, 0.03, 0);
  },
  screwdriver(g) {
    const h = cyl(g, 0.016, 0.018, 0.1, M(0xb3261e, 0.6), 0, 0, 0); h.rotation.z = Math.PI / 2; h.position.set(-0.05, 0, 0);
    const s = cyl(g, 0.004, 0.004, 0.12, M(0xaaaaaa, 0.3, 0.9), 0, 0, 0); s.rotation.z = Math.PI / 2; s.position.set(0.06, 0, 0);
  },
  card(g, c = 0x2d6ca8) {
    box(g, 0.085, 0.002, 0.054, M(c, 0.5), 0, -0.001, 0);
    box(g, 0.02, 0.003, 0.015, M(0xc9a25a, 0.3, 0.8), -0.02, -0.001, 0.008);
  },
  valve(g) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 20), M(0x8a2a1a, 0.6, 0.4));
    g.add(t);
    for (let i = 0; i < 3; i++) { const s = box(g, 0.2, 0.012, 0.012, M(0x8a2a1a, 0.6, 0.4), 0, -0.006, 0); s.rotation.z = (i * Math.PI) / 3; }
  },
  crank(g) {
    const m = M(0x7a7a72, 0.4, 0.8);
    const a = cyl(g, 0.012, 0.012, 0.2, m, 0, -0.1, 0);
    box(g, 0.12, 0.016, 0.016, m, 0.06, 0.1, 0).position.y = 0.1;
    const h = cyl(g, 0.016, 0.016, 0.06, M(0x2a2a2a), 0, 0, 0); h.position.set(0.12, 0.13, 0);
    a.position.y = 0;
  },
  fuse(g) {
    cyl(g, 0.018, 0.018, 0.08, M(0xd8d0bc, 0.2, 0, 0x332200, 0.3), 0, -0.04, 0);
    for (const y of [-0.045, 0.045]) cyl(g, 0.02, 0.02, 0.015, M(0xb39a5c, 0.3, 0.8), 0, y - 0.007, 0);
  },
  photo(g) {
    box(g, 0.09, 0.002, 0.11, M(0xe8e4d8, 0.8), 0, -0.001, 0);
    box(g, 0.075, 0.003, 0.075, M(0x3a3530, 0.6), 0, -0.001, -0.01);
  },
  tape(g) {
    box(g, 0.1, 0.016, 0.064, M(0x1a1a1a, 0.5), 0, -0.008, 0);
    box(g, 0.06, 0.017, 0.02, M(0xd8d0bc, 0.8), 0, -0.008, 0.015);
  },
  paper(g) { box(g, 0.1, 0.002, 0.14, M(0xd8d0bc, 0.9, 0, 0x2a2418, 0.3), 0, -0.001, 0); },
};

export function buildItemModel(model, color) {
  const g = new THREE.Group();
  (ITEM_MODELS[model] || ITEM_MODELS.paper)(g, color);
  return g;
}
