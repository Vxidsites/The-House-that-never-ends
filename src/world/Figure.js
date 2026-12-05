import * as THREE from 'three';
import { canvasTexture } from './Textures.js';
import { mulberry32 } from '../core/util.js';

// The kidnapper: a jointed figure (hips > spine > chest > neck > head, shoulder > upper arm >
// forearm > hand, thigh > shin > foot) so he can walk, search, raise the knife and strike.
// Long wool coat, a stained leather apron, gloves, and a stitched sack over his head.

let MATS = null;
function mats() {
  if (MATS) return MATS;
  const r = mulberry32(77);
  const wool = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#26231f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? 0 : 70},${r() < 0.5 ? 0 : 62},${r() < 0.5 ? 0 : 54},${0.05 + r() * 0.08})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1); }
    for (let i = 0; i < 6; i++) { const g = c.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 40); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  });
  wool.wrapS = wool.wrapT = THREE.RepeatWrapping; wool.repeat.set(3, 3);
  const leather = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#3a2a1e'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 14; i++) {
      const x = r() * w, y = r() * h * 0.8, rad = 6 + r() * 26;
      const g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(40,6,4,.85)'); g.addColorStop(1, 'rgba(40,6,4,0)');
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      c.fillStyle = 'rgba(35,5,3,.6)'; c.fillRect(x - 1, y, 2 + r() * 2, 20 + r() * 60);
    }
  });
  const sack = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#8b7a5c'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(60,48,30,${0.25 + r() * 0.2})`; c.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(60,48,30,${0.2 + r() * 0.2})`; c.fillRect(x, 0, 1, h); }
    for (let i = 0; i < 10; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * 30; const g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, `rgba(${r() < 0.4 ? '60,10,5' : '40,30,15'},.55)`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  });
  sack.wrapS = THREE.RepeatWrapping;
  MATS = {
    coat: new THREE.MeshStandardMaterial({ map: wool, roughness: 0.95, color: 0xb0a898 }),
    trousers: new THREE.MeshStandardMaterial({ map: wool, roughness: 0.95, color: 0x707070 }),
    apron: new THREE.MeshStandardMaterial({ map: leather, roughness: 0.55, metalness: 0.05 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x111110, roughness: 0.4, metalness: 0.1 }),
    boot: new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.5 }),
    sack: new THREE.MeshStandardMaterial({ map: sack, roughness: 1 }),
    hole: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    rope: new THREE.MeshStandardMaterial({ color: 0x6b5a3a, roughness: 1 }),
    stitch: new THREE.MeshStandardMaterial({ color: 0x1c140c, roughness: 1 }),
    blade: new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.18, metalness: 1 }),
    handle: new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6 }),
    buckle: new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.35, metalness: 0.8 }),
  };
  for (const m of Object.values(MATS)) m.userData.shared = true;
  return MATS;
}

const cap = (r, len, mat, seg = 10) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, seg), mat); m.castShadow = true; return m; };
const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

function buildKnife(m) {
  const k = new THREE.Group();
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.026), m.handle); h.position.y = -0.02; k.add(h);
  for (const y of [-0.06, 0.0]) { const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.032, 6), m.buckle); rv.rotation.z = Math.PI / 2; rv.position.y = y; k.add(rv); }
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.03), m.buckle); guard.position.y = 0.05; k.add(guard);
  // blade: tapered extrusion
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.032, 0); s.lineTo(0.03, 0.2); s.quadraticCurveTo(0.024, 0.27, 0, 0.3); s.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
  geo.translate(-0.016, 0, -0.002);
  const b = new THREE.Mesh(geo, m.blade); b.position.y = 0.055; b.castShadow = true; k.add(b);
  return k;
}

export function buildKidnapper() {
  const m = mats();
  const root = new THREE.Group();
  const hips = joint(root, 0, 1.02, 0);
  // legs
  const legs = {};
  for (const side of [-1, 1]) {
    const thigh = joint(hips, side * 0.12, -0.02, 0);
    const t = cap(0.085, 0.36, m.trousers); t.position.y = -0.24; thigh.add(t);
    const shin = joint(thigh, 0, -0.48, 0);
    const s = cap(0.07, 0.36, m.trousers); s.position.y = -0.22; shin.add(s);
    const foot = joint(shin, 0, -0.46, 0);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.12, 0.3), m.boot); boot.position.set(0, -0.02, 0.06); boot.castShadow = true; foot.add(boot);
    const toe = cap(0.06, 0.04, m.boot, 8); toe.rotation.x = Math.PI / 2; toe.position.set(0, -0.03, 0.2); foot.add(toe);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.2, 10), m.boot); shaft.position.y = 0.08; foot.add(shaft);
    legs[side < 0 ? 'L' : 'R'] = { thigh, shin, foot };
  }
  // torso
  const spine = joint(hips, 0, 0.05, 0);
  const coatPts = [[0.33, -0.62], [0.31, -0.4], [0.27, -0.1], [0.25, 0.15], [0.29, 0.42], [0.32, 0.6], [0.26, 0.68], [0.1, 0.72]].map(([r, y]) => new THREE.Vector2(r, y));
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatPts, 22), m.coat);
  coat.scale.z = 0.7; coat.castShadow = true; coat.material.side = THREE.DoubleSide; spine.add(coat);
  // apron: a curved leather panel in front with neck strap and waist tie
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.345, 1.0, 16, 1, true, -0.95, 1.9), m.apron);
  apron.scale.z = 0.74; apron.position.set(0, -0.05, 0.012); apron.castShadow = true; apron.material.side = THREE.DoubleSide; spine.add(apron);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.012, 6, 30), m.apron); tie.rotation.x = Math.PI / 2; tie.scale.y = 0.72; tie.position.y = 0.16; spine.add(tie);
  const chest = joint(spine, 0, 0.5, 0);
  for (const side of [-1, 1]) { const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.012), m.apron); strap.position.set(side * 0.12, 0.08, 0.2); strap.rotation.z = side * 0.35; chest.add(strap); }
  const sh = cap(0.13, 0.42, m.coat); sh.rotation.z = Math.PI / 2; sh.position.y = 0.15; sh.scale.set(1, 1, 0.8); chest.add(sh);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8), m.buckle); b.rotation.x = Math.PI / 2; b.position.set(0.09, -0.05 - i * 0.16, 0.235); chest.add(b); }
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.12, 14, 1, true), m.coat); collar.position.y = 0.26; collar.material.side = THREE.DoubleSide; chest.add(collar);
  // head
  const neck = joint(chest, 0, 0.26, 0.01);
  const head = joint(neck, 0, 0.14, 0.01);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), m.sack); skull.scale.set(0.95, 1.18, 1.02); skull.castShadow = true; head.add(skull);
  // slumped peak of the sack
  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 10), m.sack); peak.position.set(0.03, 0.15, -0.03); peak.rotation.z = -0.9; head.add(peak);
  for (const x of [-0.05, 0.05]) {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), m.hole); hole.scale.y = 0.7 + Math.random() * 0.2; hole.position.set(x, 0.03, 0.128); hole.rotation.y = x * 2.2; head.add(hole);
    for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.016, 0.004), m.stitch); const a = (i / 5) * Math.PI * 2; st.position.set(x + Math.cos(a) * 0.033, 0.03 + Math.sin(a) * 0.026, 0.127); st.rotation.z = a; head.add(st); }
  }
  for (let i = 0; i < 7; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.02, 0.004), m.stitch); st.position.set(-0.045 + i * 0.015, -0.065, 0.122); head.add(st); }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.004, 0.004), m.stitch); mouth.position.set(0, -0.065, 0.123); head.add(mouth);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 18), m.rope); rope.rotation.x = Math.PI / 2; rope.position.y = -0.13; head.add(rope);
  const knot = cap(0.016, 0.06, m.rope, 6); knot.position.set(0.02, -0.17, -0.07); knot.rotation.z = 0.4; head.add(knot);
  // arms
  const arms = {};
  for (const side of [-1, 1]) {
    const shoulder = joint(chest, side * 0.25, 0.14, 0);
    const up = cap(0.075, 0.3, m.coat); up.position.y = -0.2; shoulder.add(up);
    const fore = joint(shoulder, 0, -0.4, 0);
    const f = cap(0.065, 0.26, m.coat); f.position.y = -0.17; fore.add(f);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 10), m.coat); cuff.position.y = -0.33; fore.add(cuff);
    const hand = joint(fore, 0, -0.38, 0);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.04), m.glove); palm.position.y = -0.04; hand.add(palm);
    for (let i = 0; i < 4; i++) { const fi = cap(0.011, 0.05, m.glove, 6); fi.position.set(-0.027 + i * 0.018, -0.115, 0.012); fi.rotation.x = 0.5; hand.add(fi); }
    const th = cap(0.012, 0.04, m.glove, 6); th.position.set(side * -0.04, -0.06, 0.02); th.rotation.z = side * 0.6; hand.add(th);
    arms[side < 0 ? 'L' : 'R'] = { shoulder, fore, hand };
  }
  const knife = buildKnife(m);
  knife.position.set(0, -0.1, 0.02);
  knife.rotation.x = Math.PI - 0.15; // blade continues the line of the arm
  arms.R.hand.add(knife);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  root.userData.rig = { hips, spine, chest, neck, head, legs, arms, knife };
  root.userData.pose = { walk: 0, speed: 0, lean: 0, raise: 0, stab: 0, look: 0, sit: 0, t: 0 };
  return root;
}

// Pose the rig. p: { walk phase, speed 0..1.5, lean, raise 0..1 (knife up), stab 0..1, look (head yaw), sit 0..1, t }
export function poseFigure(root, p) {
  const r = root.userData.rig;
  const a = Math.min(1.2, p.speed);
  const s = Math.sin(p.walk), c = Math.cos(p.walk);
  const breathe = Math.sin(p.t * 1.6) * 0.015;
  r.hips.position.y = 1.02 - Math.abs(c) * 0.04 * a - (p.sit || 0) * 0.5;
  r.hips.rotation.y = s * 0.08 * a;
  r.spine.rotation.x = 0.06 + 0.12 * a + (p.lean || 0) + breathe;
  r.chest.rotation.y = -s * 0.12 * a;
  r.chest.rotation.x = 0.05 + breathe;
  r.neck.rotation.x = -0.1 - (p.lean || 0) * 0.5 + (p.raise || 0) * -0.1;
  r.head.rotation.y = p.look || 0;
  r.head.rotation.z = Math.sin(p.t * 0.7) * 0.06 + 0.08; // the slight, wrong tilt
  for (const [side, k] of [['L', 1], ['R', -1]]) {
    const L = r.legs[side];
    const ph = k > 0 ? s : -s;
    const knee = Math.max(0, k > 0 ? -Math.sin(p.walk - 0.9) : Math.sin(p.walk - 0.9));
    L.thigh.rotation.x = -ph * 0.55 * a - (p.sit || 0) * 1.5;
    L.shin.rotation.x = knee * 0.95 * a + (p.sit || 0) * 1.5;
    L.foot.rotation.x = -knee * 0.3 * a;
  }
  const L = r.arms.L, R = r.arms.R;
  L.shoulder.rotation.x = s * 0.45 * a; L.shoulder.rotation.z = -0.12;
  L.fore.rotation.x = -0.25 - Math.max(0, s) * 0.3 * a;
  // knife arm: walking swing -> raised overhead -> driven forward
  const swing = -s * 0.35 * a;
  const lowGuard = { sx: -0.35 + swing * 0.4, sz: 0.1, fx: -0.9 };
  const raised = { sx: -2.75, sz: 0.25, fx: -0.6 };
  const struck = { sx: -1.05, sz: 0.05, fx: -0.05 };
  const lerp = (x, y, t) => x + (y - x) * t;
  const hold = p.speed > 1 ? 1 : 0.4;
  let sx = lerp(swing, lowGuard.sx, hold), sz = lerp(0.12, lowGuard.sz, hold), fx = lerp(-0.25, lowGuard.fx, hold);
  sx = lerp(sx, raised.sx, p.raise || 0); sz = lerp(sz, raised.sz, p.raise || 0); fx = lerp(fx, raised.fx, p.raise || 0);
  sx = lerp(sx, struck.sx, p.stab || 0); sz = lerp(sz, struck.sz, p.stab || 0); fx = lerp(fx, struck.fx, p.stab || 0);
  R.shoulder.rotation.x = sx; R.shoulder.rotation.z = sz; R.fore.rotation.x = fx;
  R.hand.rotation.x = (p.raise || 0) * -0.4 + (p.stab || 0) * 0.3;
  if (p.reach) { L.shoulder.rotation.x = -1.3 * p.reach; L.fore.rotation.x = -0.3 * p.reach; L.shoulder.rotation.z = 0.1; }
}
