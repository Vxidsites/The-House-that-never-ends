import * as THREE from 'three';
import { surfaceMaterial } from '../world/Textures.js';
import { buildProp } from '../world/Props.js';
import { buildKidnapper, poseFigure } from '../world/Figure.js';

// Live background for the title screen: a long hallway, one bulb on its last legs,
// a door open at the far end and a man standing in it.
export class MenuScene {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 80);
    addEventListener('resize', () => { this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); });
  }

  build() {
    const root = new THREE.Group();
    const W = 2.2, L = 16, H = 2.7;
    const wall = surfaceMaterial('wallpaper_green', { bump: 0.8 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; root.add(m); return m; };
    const floor = surfaceMaterial('wood_floor', { repeat: 1 });
    add(new THREE.PlaneGeometry(W, L), floor, 0, 0, -L / 2, -Math.PI / 2);
    add(new THREE.PlaneGeometry(W, L), surfaceMaterial('ceiling'), 0, H, -L / 2, Math.PI / 2);
    add(new THREE.PlaneGeometry(L, H), wall, -W / 2, H / 2, -L / 2, 0, Math.PI / 2);
    add(new THREE.PlaneGeometry(L, H), wall, W / 2, H / 2, -L / 2, 0, -Math.PI / 2);
    const trim = surfaceMaterial('trim_wood', { bump: 0.2 });
    for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, L), trim); b.position.set(sd * (W / 2 - 0.015), 0.06, -L / 2); root.add(b); }
    // far wall with an open doorway, warm light behind it
    const endZ = -L;
    for (const sd of [-1, 1]) add(new THREE.PlaneGeometry(0.6, H), wall, sd * 0.8, H / 2, endZ);
    add(new THREE.PlaneGeometry(1.0, H - 2.15), wall, 0, 2.15 + (H - 2.15) / 2, endZ);
    const back = add(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xffb070 }), 0, 1.5, endZ - 3.2);
    void back;
    const door = buildProp('staffdoor'); door.position.set(-0.5, 0, endZ - 0.4); door.rotation.y = 1.25; door.scale.set(0.85, 0.95, 1); root.add(door);
    const spill = new THREE.PointLight(0xffa860, 40, 14, 1.4); spill.position.set(0, 1.6, endZ - 1.5); root.add(spill);
    // props along the walls
    const P = (m, x, z, ry, s = 1) => { const o = buildProp(m); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); root.add(o); };
    P('side_table', -0.85, -4.5, Math.PI / 2); P('phone', -0.85, -4.5, Math.PI / 2);
    const ph = root.children[root.children.length - 1]; ph.position.y = 0.62;
    P('clock', 0.92, -7, -Math.PI / 2);
    P('radiator', -1.05, -9.5, Math.PI / 2);
    P('picture', -1.08, -2.5, Math.PI / 2); P('picture', 1.08, -5.5, -Math.PI / 2); P('picture', 1.08, -11, -Math.PI / 2);
    P('debris', 0.2, -6); P('debris', -0.4, -10.5);
    // the bulb
    this.bulbLight = new THREE.PointLight(0xffd59a, 10, 8, 1.6); this.bulbLight.position.set(0, 2.3, -3.5); root.add(this.bulbLight);
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd59a, emissiveIntensity: 3 })); this.bulb.position.set(0, 2.35, -3.5); root.add(this.bulb);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.33, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); cord.position.set(0, 2.54, -3.5); root.add(cord);
    root.add(new THREE.AmbientLight(0x404858, 0.15));
    // him
    const k = buildKidnapper();
    k.position.set(0.05, 0, endZ - 0.6);
    root.add(k);
    this.k = k;
    this.root = root;
  }

  start() {
    const g = this.game;
    if (this.active) return;
    if (!this.root) this.build();
    g.engine.scene.add(this.root);
    g.engine.scene.background = new THREE.Color(0x020202);
    g.engine.scene.fog = new THREE.FogExp2(0x020202, 0.09);
    g.engine.activeCamera = this.cam;
    this.t = 0;
    this.active = true;
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this.root.parent?.remove(this.root);
    this.game.engine.activeCamera = this.game.engine.camera;
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const t = this.t;
    // slow push down the corridor with a little handheld drift
    const z = -0.5 - Math.sin(t * 0.05) * 1.6 - 1.6;
    this.cam.position.set(Math.sin(t * 0.31) * 0.04, 1.58 + Math.sin(t * 0.47) * 0.02, z);
    this.cam.lookAt(Math.sin(t * 0.2) * 0.15, 1.45, -16);
    // the bulb is dying
    const n = Math.sin(t * 13) * Math.sin(t * 5.3 + 1) * Math.sin(t * 0.9);
    const off = n > 0.6 || (Math.sin(t * 0.37) > 0.985);
    this.bulbLight.intensity = off ? 0.3 : 9 + Math.random() * 1.5;
    this.bulb.material.emissiveIntensity = off ? 0.05 : 3;
    // he breathes; every so often his head turns a little
    poseFigure(this.k, { walk: 0, speed: 0, lean: 0, raise: 0, stab: 0, look: Math.sin(t * 0.13) > 0.8 ? 0.35 : 0, t });
  }
}
