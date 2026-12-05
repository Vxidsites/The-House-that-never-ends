import * as THREE from 'three';
import { buildProp, buildItemModel, buildSilhouette, M, box } from './Props.js';
import { surfaceMaterial, textTexture } from './Textures.js';
import { ITEMS } from '../story/Items.js';
import { DEG } from '../core/util.js';

// Entity factories. Each entity: { id, type, obj, cells, colliders, interact?, update?, hit? }

const SIDE = { N: [0, -1, 0], S: [0, 1, 180], E: [1, 0, -90], W: [-1, 0, 90] };

function cellIdx(level, spec) { return [level.idx(spec.at[0], spec.at[1])]; }

// Position an object inside its cell. `against`/`wall` push it to one side of the cell.
function place(level, spec, obj, depth = 0.5) {
  if (spec.pos) {
    obj.position.set(spec.pos[0], spec.y || 0, spec.pos[1]);
    obj.rotation.y = (spec.rot ?? 0) * DEG;
    return obj;
  }
  const { x, z } = level.center(spec.at[0], spec.at[1]);
  const S = level.S;
  let px = x, pz = z, rot = spec.rot ?? 0;
  const side = spec.wall || spec.against;
  if (side) {
    const [sx, sz, r] = SIDE[side];
    px += sx * (S / 2 - depth / 2 - 0.02);
    pz += sz * (S / 2 - depth / 2 - 0.02);
    if (spec.rot === undefined) rot = r;
  }
  px += spec.off?.[0] || 0; pz += spec.off?.[1] || 0;
  obj.position.set(px, spec.y || 0, pz);
  obj.rotation.y = rot * DEG;
  return obj;
}

function hitFrom(obj, pad = 0.05) {
  obj.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(obj).expandByScalar(pad);
}

function frontOf(obj, dist) {
  const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y);
  return { x: obj.position.x + f.x * dist, z: obj.position.z + f.z * dist, yaw: Math.atan2(-f.x, -f.z), dir: f };
}

function act(level, name, ...args) {
  if (!name) return;
  if (typeof name === 'function') return name(level, level.game, ...args);
  const fn = level.def.script?.actions?.[name];
  if (fn) return fn.call(level.def.script, level, level.game, ...args);
  console.warn('missing action', name);
}

const PROP_DEPTH = { dumpster: 1.25, pickup_truck: 4.8, bed: 2.05, wardrobe: 0.62, dresser: 0.52, nightstand: 0.47, toychest: 0.52, desk: 0.66, bookshelf: 0.37, clock: 0.32, counter: 0.62, kitchen_sink: 0.62, fridge: 0.72, stove: 0.64, toilet: 0.7, bathtub: 1.72, sink: 0.45, shelf: 0.44, workbench: 0.78, filing: 0.62, monitor_station: 0.72, console: 0.75, locker: 0.57, tv: 0.5, sofa: 0.86, breaker_panel: 0.16, junction_box: 0.2, keypad: 0.06, card_reader: 0.06, lever: 0.14, intercom: 0.07, picture: 0.05, calendar: 0.02, wall_note: 0.02, vent_grate: 0.06, staffdoor: 0.14, elevator: 0.22, cell_bars: 0.1, pipes: 0.5, generator: 1.0, boiler: 1.1, cot: 1.9, gurney: 1.9, stall: 1.2 };

export function createEntity(level, spec) {
  const fn = FACTORY[spec.t];
  if (!fn) { console.warn('Unknown entity type', spec.t); return null; }
  const e = fn(level, spec);
  if (e) { e.type = e.type || spec.t; e.spec = spec; e.id = e.id ?? spec.id; }
  return e;
}

const FACTORY = {
  prop(level, spec) {
    const obj = buildProp(spec.model, spec);
    place(level, spec, obj, spec.depth ?? PROP_DEPTH[spec.model] ?? 0.6);
    if (spec.scale) obj.scale.setScalar(spec.scale);
    const e = { obj, cells: cellIdx(level, spec), colliders: [] };
    level.root.add(obj);
    if (spec.model === 'tree_dead' || spec.model === 'water_tower' || spec.model === 'smokestack' || spec.model === 'floodlight' || spec.model === 'speaker_pole' || spec.model === 'neon_sign') {
      const r = { tree_dead: 0.35, water_tower: 0, smokestack: 1.7, floodlight: 0.2, speaker_pole: 0.12, neon_sign: 0.1 }[spec.model] * (spec.scale || 1);
      if (r > 0 && spec.solid !== false) e.colliders.push(level.addCollider({ minX: obj.position.x - r, maxX: obj.position.x + r, minZ: obj.position.z - r, maxZ: obj.position.z + r, minY: 0, maxY: 6 }));
    } else if (spec.solid !== false) e.colliders.push(level.colliderFromObject(obj, 0.02));
    if (spec.nav) level.setBlocking(e, true, !!spec.sight);
    if (spec.examine) {
      e.hit = hitFrom(obj);
      e.interact = { prompt: () => spec.examineLabel || 'Examine', use: (g) => g.ui.thought(spec.examine) };
    }
    if (spec.model === 'tv') {
      const screen = obj.children.find((c) => c.userData.screen);
      e.update = (dt) => { if (screen) screen.material.emissiveIntensity = 0.5 + Math.random() * 0.6; };
      screen.material = screen.material.clone();
      level.lights.push(Object.assign(new THREE.PointLight(0x8fa8c0, 12, 6, 1.6), {}));
      const tvl = level.lights[level.lights.length - 1];
      tvl.position.copy(obj.position).add(new THREE.Vector3(0, 0.8, 0).add(frontOfVec(obj, 0.6)));
      level.root.add(tvl);
      e.update = () => { screen.material.emissiveIntensity = 0.5 + Math.random() * 0.6; tvl.intensity = 9 + Math.random() * 7; };
      e.sound = 0;
      const u = e.update;
      e.update = (dt) => { u(dt); e.sound -= dt; if (e.sound <= 0) { e.sound = 1.1; level.game.audio.play('tv', { pos: { x: obj.position.x, y: 1, z: obj.position.z }, vol: 0.7 }); } };
    }
    if (spec.model === 'water_tower' || spec.model === 'neon_sign' || spec.model === 'floodlight') {
      const beacon = []; obj.traverse((o) => { if (o.userData.beacon || o.userData.neon) beacon.push(o); });
      if (beacon.length) e.update = () => { const on = Math.sin(level.time * 2.4) > 0 || spec.model === 'neon_sign' && Math.random() > 0.03; beacon.forEach((b) => { b.material.emissiveIntensity = on ? (b.userData.neon ? 1.2 : 3) : 0.1; }); };
    }
    return e;
  },

  item(level, spec) {
    if (level.state.picked.includes(spec.id)) return null;
    const def = ITEMS[spec.item];
    const obj = buildItemModel(def.model, def.color);
    place(level, spec, obj);
    obj.position.y = (spec.y ?? 0) + 0.03;
    obj.rotation.y = Math.random() * Math.PI * 2;
    obj.scale.setScalar(spec.scale || 1.6);
    // a faint glint so pickups are findable in the dark
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: 0.5 }));
    glint.position.y = 0.05; obj.add(glint);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.12) };
    e.update = () => { glint.material.opacity = 0.15 + 0.45 * Math.max(0, Math.sin(level.time * 3 + obj.position.x)); };
    e.interact = {
      prompt: () => `Take ${def.name}`,
      use: (g) => {
        g.inventory.add(spec.item, spec.count || 1);
        level.state.picked.push(spec.id);
        g.audio.play('pickup');
        level.removeEntity(e);
        act(level, spec.onTake);
      },
    };
    return e;
  },

  container(level, spec) {
    const obj = buildProp(spec.model, spec);
    place(level, spec, obj, spec.depth ?? PROP_DEPTH[spec.model] ?? 0.5);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), colliders: [level.colliderFromObject(obj, 0.02)], hit: hitFrom(obj, 0.06) };
    const searched = () => level.state.searched.includes(spec.id);
    let busy = false;
    e.interact = {
      prompt: () => (busy ? null : searched() ? `${spec.label || 'Search'} (searched)` : `Search ${spec.label || ''}`.trim()),
      use: (g) => {
        if (busy) return;
        if (searched()) { g.ui.toast('Nothing else here.'); return; }
        if (spec.requires && !g.inventory.has(spec.requires)) { g.audio.play('locked'); g.ui.thought(spec.lockedMsg || 'It won\'t open.'); return; }
        busy = true;
        g.audio.play('search', { pos: obj.position });
        g.emitNoise(obj.position.x, obj.position.z, spec.noise ?? 2.5, 'search');
        setTimeout(() => {
          busy = false;
          level.state.searched.push(spec.id);
          const found = [];
          for (const it of spec.contains || []) {
            const [id, n] = Array.isArray(it) ? it : [it, 1];
            g.inventory.add(id, n, true);
            found.push(ITEMS[id].name + (n > 1 ? ` ×${n}` : ''));
          }
          if (spec.doc) { g.readDoc(spec.doc); }
          if (found.length) { g.audio.play('pickup'); found.forEach((f) => g.ui.toast('Found: ' + f)); }
          else if (!spec.doc) g.ui.toast(spec.emptyMsg || 'Empty.');
          act(level, spec.onSearch);
        }, 650);
      },
    };
    return e;
  },

  note(level, spec) {
    const obj = buildProp(spec.model || 'paper', spec);
    place(level, spec, obj, spec.depth ?? PROP_DEPTH[spec.model] ?? 0.04);
    if (spec.y) obj.position.y = spec.y;
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, spec.model === 'calendar' ? 0.15 : 0.12) };
    e.interact = { prompt: () => spec.label || 'Read', use: (g) => { g.audio.play('paper'); g.readDoc(spec.doc); act(level, spec.onRead); } };
    return e;
  },

  recorder(level, spec) {
    const obj = buildProp('recorder');
    place(level, spec, obj);
    obj.position.y = spec.y ?? 0;
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.15) };
    e.interact = { prompt: () => (level.game.voice.busy ? null : 'Play tape'), use: (g) => { g.playTape(spec.doc); act(level, spec.onPlay); } };
    return e;
  },

  hide(level, spec) {
    const obj = buildProp(spec.model, spec);
    place(level, spec, obj, spec.depth ?? PROP_DEPTH[spec.model] ?? 0.6);
    level.root.add(obj);
    const kind = spec.kind || (spec.model === 'wardrobe' ? 'closet' : spec.model === 'locker' ? 'locker' : spec.model === 'bathtub' ? 'closet' : 'under');
    const col = level.colliderFromObject(obj, 0.02);
    const e = { obj, kind, cells: cellIdx(level, spec), colliders: [col], hit: hitFrom(obj, 0.05) };
    const inner = frontOf(obj, kind === 'under' ? 0 : -0.05);
    e.viewPos = { x: inner.x, z: inner.z, y: kind === 'under' ? 0.22 : spec.model === 'bathtub' ? 0.75 : spec.model === 'dumpster' ? 0.95 : 1.45, yaw: inner.yaw };
    const out = frontOf(obj, (PROP_DEPTH[spec.model] || 0.6) / 2 + 0.55);
    if (spec.model === 'bed' || spec.model === 'cot' || spec.model === 'pickup_truck') { const o2 = frontOf(obj, 0); const side = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y); const sd = spec.model === 'pickup_truck' ? 1.45 : 1.0; e.exitPos = { x: o2.x + side.x * sd, z: o2.z + side.z * sd }; e.viewPos.yaw = Math.atan2(-side.x, -side.z); }
    else if (spec.model === 'bathtub') { const side = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y); e.exitPos = { x: obj.position.x + side.x * 0.95, z: obj.position.z + side.z * 0.95 }; e.viewPos.yaw = Math.atan2(-side.x, -side.z); }
    else e.exitPos = { x: out.x, z: out.z };
    e.interact = {
      prompt: () => (kind === 'under' ? `Hide under the ${spec.label || spec.model}` : `Hide in the ${spec.label || spec.model}`),
      use: (g) => g.player.enterHide(e),
    };
    return e;
  },

  door(level, spec) {
    const S = level.S;
    const [cx, cz] = spec.at;
    const cells = spec.cells || [spec.at];
    const n = cells.length;
    let x = 0, z = 0;
    for (const [qx, qz] of cells) { const c = level.center(qx, qz); x += c.x / n; z += c.z / n; }
    const alongX = n > 1 ? cells[0][1] === cells[1][1] : level.isSolidCell(cx - 1, cz) && level.isSolidCell(cx + 1, cz);
    const OW = S * n; // opening width
    const D = Math.min(0.3, S); // wall depth
    const kind = spec.kind || 'wood';
    const isGate = kind === 'gate' || kind === 'bars';
    const H = level.H;
    const doorH = isGate ? Math.min(H, spec.gateH || H) : 2.25;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = alongX ? 0 : Math.PI / 2;
    level.root.add(g);
    const wallMat = surfaceMaterial(level.zone(cx, cz).wall || level.def.wall || 'plaster', { bump: 0.8 });
    const fill = isGate ? 0 : Math.max(OW < 1.3 ? 0 : 0.15, (OW - (spec.width || 1.0)) / 2);
    const pw = OW - fill * 2;
    const statics = [];
    if (fill > 0) {
      statics.push(box(g, fill, H, D, wallMat, -OW / 2 + fill / 2, 0, 0));
      statics.push(box(g, fill, H, D, wallMat, OW / 2 - fill / 2, 0, 0));
    }
    if (doorH < H) statics.push(box(g, OW, H - doorH, D, wallMat, 0, doorH, 0));
    if (!isGate && S <= 0.5) {
      // painted door casing on both faces
      const cm = surfaceMaterial(level.zone(cx, cz).trim || level.def.trim || 'trim_paint', { bump: 0.2, roughness: 0.6 });
      for (const sd of [-1, 1]) {
        box(g, 0.07, doorH + 0.07, 0.025, cm, -pw / 2 - 0.035, 0, sd * (D / 2 + 0.012));
        box(g, 0.07, doorH + 0.07, 0.025, cm, pw / 2 + 0.035, 0, sd * (D / 2 + 0.012));
        box(g, pw + 0.14, 0.07, 0.025, cm, 0, doorH, sd * (D / 2 + 0.012));
      }
    }
    const pivot = new THREE.Group();
    g.add(pivot);
    let panel;
    const colors = { wood: 0x4a3222, metal: 0x4a5250, front: 0x3a2416, cell: 0x4a5250 };
    if (isGate) {
      const m = M(0x3d403e, 0.5, 0.8);
      for (let i = 0; i < Math.floor(OW / 0.18); i++) { const b = box(pivot, 0.05, doorH, 0.05, m, -OW / 2 + 0.1 + i * 0.18, 0, 0); b.castShadow = true; }
      for (const y of [0.3, doorH / 2, doorH - 0.2]) box(pivot, OW, 0.08, 0.08, m, 0, y, 0);
      if (kind === 'gate') { const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshStandardMaterial({ map: textTexture(spec.sign || 'NO ENTRY', { w: 256, h: 96, bg: '#8a6a1a', fg: '#111', font: 'bold 44px Arial' }) })); sign.position.set(0, 1.6, 0.05); pivot.add(sign); }
    } else {
      pivot.position.x = -pw / 2;
      panel = box(pivot, pw - 0.04, 2.2, 0.045, M(colors[kind] || 0x4a3222, 0.7, kind === 'metal' || kind === 'cell' ? 0.5 : 0), pw / 2, 0, 0);
      box(pivot, 0.04, 0.04, 0.12, M(0xb39a5c, 0.35, 0.8), pw - 0.12, 1.0, 0);
      if (kind === 'wood' || kind === 'front') { // raised panels
        const pm = M(kind === 'front' ? 0x33200f : 0x56392a, 0.65);
        for (const fz of [0.028, -0.028]) for (const [py, ph] of [[0.15, 0.85], [1.15, 0.9]]) for (const sd of [-1, 1]) box(pivot, pw * 0.36, ph, 0.012, pm, pw / 2 + sd * pw * 0.21, py, fz);
      }
      if (kind === 'cell') { box(pivot, 0.3, 0.2, 0.08, M(0x111111), pw / 2, 1.55, 0); }
      if (kind === 'front') { box(pivot, pw - 0.2, 0.5, 0.08, M(0x2a180c), pw / 2, 1.4, 0); }
    }
    const col = level.addCollider({ minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: doorH });
    // collider box spans the opening
    const setCol = () => {
      level.removeCollider(col);
      const hw = OW / 2, t = Math.min(0.12, D / 2);
      if (alongX) Object.assign(col, { minX: x - hw, maxX: x + hw, minZ: z - t, maxZ: z + t });
      else Object.assign(col, { minX: x - t, maxX: x + t, minZ: z - hw, maxZ: z + hw });
      level.addCollider(col);
    };
    setCol();
    const e = { obj: g, cells: cells.map(([qx, qz]) => level.idx(qx, qz)), colliders: [col], kind, isGate, alongX, aiCanOpen: spec.aiCanOpen ?? !isGate, ai: 0 };
    level.registerCellEntity(e);
    for (const st of statics) level.colliderFromObject(st, 0);
    e.locked = spec.locked && !level.state.unlocked.includes(spec.id);
    e.open = level.state.opened.includes(spec.id) || !!spec.startOpen;
    e.t = e.open ? 1 : 0;
    e.blocksPlayerPath = () => !e.open && (e.locked || isGate) && !spec.puzzleOpen;
    const applyBlock = () => {
      col.enabled = e.t < 0.6;
      level.setBlocking(e, !e.open && (!e.aiCanOpen || isGate && !e.open), !e.open && !isGate);
    };
    const visual = () => {
      if (isGate) pivot.position.y = e.t * (doorH - 0.25);
      else pivot.rotation.y = -e.t * (Math.PI / 2) * (e.swing || 1);
    };
    visual(); applyBlock();
    e.hit = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, 1.1, z), alongX ? new THREE.Vector3(OW, 2.2, 0.5) : new THREE.Vector3(0.5, 2.2, OW));
    e.setOpen = (open, silent, who = 'player') => {
      if (e.open === open) return;
      e.open = open;
      if (open && who !== 'ai' && !level.state.opened.includes(spec.id) && spec.persist !== false) level.state.opened.push(spec.id);
      if (!open) { const i = level.state.opened.indexOf(spec.id); if (i >= 0) level.state.opened.splice(i, 1); }
      // swing away from whoever opens it
      if (!isGate && open) {
        const p = who === 'ai' ? level.game.ai?.pos : level.game.player.pos;
        if (p) { const localZ = alongX ? p.z - z : p.x - x; e.swing = localZ > 0 ? -1 : 1; }
      }
      applyBlock();
      if (!silent) {
        const pos = { x, y: 1.2, z };
        if (isGate) level.game.audio.play('gate', { pos });
        else level.game.audio.play(open ? 'door_open' : 'door_close', { pos });
        if (who !== 'ai') level.game.emitNoise(x, z, isGate ? 14 : kind === 'front' ? 8 : (spec.noise ?? 4.5), 'door');
      }
    };
    e.update = (dt) => {
      const target = e.open ? 1 : 0;
      if (e.t !== target) {
        e.t += Math.sign(target - e.t) * dt * (isGate ? 0.6 : 2.4);
        if (Math.abs(e.t - target) < 0.02) e.t = target;
        visual(); applyBlock();
      }
      if (e.ai > 0) {
        e.ai -= dt;
        if (e.ai <= 0) {
          // AI closes doors behind itself unless the player is standing in the frame
          const pp = level.game.player.pos;
          const near = Math.hypot(pp.x - x, pp.z - z) < Math.max(OW, 1.2) * 0.8;
          const ai = level.game.ai;
          const aiNear = ai && ai.active && Math.hypot(ai.pos.x - x, ai.pos.z - z) < Math.max(OW, 1.2) * 0.8;
          if (near || aiNear) e.ai = 1; else if (!spec.aiLeavesOpen) e.setOpen(false, false, 'ai');
        }
      }
    };
    e.aiOpen = () => {
      if (e.open) return true;
      if (!e.aiCanOpen) return false;
      e.setOpen(true, false, 'ai');
      e.ai = 3.5;
      return true;
    };
    e.unlock = (silent) => {
      e.locked = false;
      if (!level.state.unlocked.includes(spec.id)) level.state.unlocked.push(spec.id);
      if (!silent) level.game.audio.play('unlock', { pos: { x, y: 1, z } });
      applyBlock();
    };
    if (!isGate || spec.interactive) {
      e.interact = {
        prompt: (g) => {
          if (e.t > 0 && e.t < 1) return null;
          if (e.locked) return spec.lockedPrompt || 'Open';
          return e.open ? (spec.noClose ? null : 'Close') : (spec.openPrompt || 'Open');
        },
        use: (g) => {
          if (e.locked) {
            if (spec.requiresFlag && !g.flag(spec.requiresFlag)) { g.audio.play('locked', { pos: { x, y: 1, z } }); g.ui.thought(spec.flagMsg || spec.lockedMsg || 'Locked.'); return; }
            if (spec.key && g.inventory.has(spec.key)) {
              if (spec.requiresFlag2 && !g.flag(spec.requiresFlag2)) { g.audio.play('locked'); g.ui.thought(spec.flag2Msg || 'Something else is holding it.'); return; }
              e.unlock();
              g.ui.toast('Used: ' + ITEMS[spec.key].name);
              if (spec.consumeKey) g.inventory.remove(spec.key);
              act(level, spec.onUnlock);
              return;
            }
            if (!spec.key && !spec.requiresFlag) { g.audio.play('locked', { pos: { x, y: 1, z } }); g.emitNoise(x, z, 3, 'rattle'); g.ui.thought(spec.lockedMsg || 'Locked.'); return; }
            if (!spec.key) { e.unlock(); e.setOpen(true); act(level, spec.onOpen); return; }
            g.audio.play('locked', { pos: { x, y: 1, z } });
            g.emitNoise(x, z, 3, 'rattle');
            g.ui.thought(spec.lockedMsg || 'Locked. I need a key.');
            return;
          }
          if (e.open && spec.noClose) return;
          e.setOpen(!e.open);
          if (e.open) act(level, spec.onOpen);
        },
      };
    }
    e.dispose = () => {};
    return e;
  },

  staffdoor(level, spec) {
    const obj = buildProp('staffdoor');
    place(level, spec, obj, 0.14);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), colliders: [level.colliderFromObject(obj, 0.02)], hit: hitFrom(obj, 0.05) };
    e.interact = { prompt: () => 'Door', use: (g) => { g.audio.play('locked', { pos: obj.position }); g.ui.thought('No handle on this side. Only a keyhole, scratched bright from use.'); } };
    e.spawn = frontOf(obj, 0.8);
    return e;
  },

  camera(level, spec) {
    const g = new THREE.Group();
    const S = level.S;
    const { x, z } = level.center(spec.at[0], spec.at[1]);
    const side = spec.wall || 'N';
    const [sx, sz, r] = SIDE[side];
    const pole = spec.pole;
    g.position.set(x + sx * (S / 2 - 0.05) + (spec.off?.[0] || 0), spec.y ?? Math.min(level.H - 0.25, 2.45), z + sz * (S / 2 - 0.05) + (spec.off?.[1] || 0));
    if (spec.pos) g.position.set(spec.pos[0], spec.y ?? 2.4, spec.pos[1]);
    if (pole) { g.position.set(x + (spec.off?.[0] || 0), spec.y ?? 4.5, z + (spec.off?.[1] || 0)); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, g.position.y, 6), M(0x3a3a38, 0.6, 0.6)); p.position.set(g.position.x, g.position.y / 2, g.position.z); level.root.add(p); }
    const mount = box(g, 0.08, 0.08, 0.25, M(0x3a3a38, 0.5, 0.6), 0, -0.04, 0);
    const head = new THREE.Group(); g.add(head);
    const body = box(head, 0.16, 0.14, 0.32, M(0xc8c6be, 0.5, 0.3), 0, -0.07, 0.18);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 12), M(0x050505, 0.1, 0.5));
    lens.rotation.x = Math.PI / 2; lens.position.set(0, 0, 0.36); head.add(lens);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    led.position.set(0.05, 0.06, 0.3); head.add(led);
    head.rotation.x = (spec.pitch ?? 18) * DEG;
    g.rotation.y = ((spec.yaw ?? r)) * DEG;
    if (!pole) mount.position.z = -0.1;
    level.root.add(g);
    const e = {
      obj: g, head, led, cells: cellIdx(level, spec),
      name: spec.name || 'CAM', baseYaw: g.rotation.y, sweep: (spec.sweep ?? 50) * DEG, speed: spec.speed ?? 0.35,
      range: spec.range ?? 13, fov: (spec.fov ?? 55) * DEG, phase: Math.random() * 6,
      disabled: level.state.disabled.includes(spec.id), backup: !!spec.backup, active: !spec.backup || level.state.vars['act_' + spec.id],
      meter: 0, glitch: 0, lookAt: 0, feedOnly: !!spec.feedOnly, high: (spec.y ?? 2.45) > 2.7 || pole,
    };
    if (e.backup && !e.active) g.visible = false;
    e.hit = hitFrom(g, 0.25);
    e.interact = {
      range: 2.6,
      prompt: (game) => {
        if (!g.visible) return null;
        if (e.disabled) return null;
        if (e.high) return null;
        return game.inventory.has('screwdriver') ? 'Disable camera (screwdriver)' : 'Camera (needs a screwdriver)';
      },
      use: (game) => {
        if (!game.inventory.has('screwdriver')) { game.ui.thought('The casing is screwed shut. If I had something to open it…'); return; }
        game.surveillance.disable(e);
      },
    };
    level.game.surveillance.register(e, level);
    return e;
  },

  monitor(level, spec) {
    const obj = buildProp('monitor_station');
    place(level, spec, obj, PROP_DEPTH.monitor_station);
    level.root.add(obj);
    const screens = [];
    obj.traverse((o) => { if (o.userData.screen) { o.material = o.material.clone(); screens.push(o); } });
    const e = { obj, cells: cellIdx(level, spec), colliders: [level.colliderFromObject(obj, 0.02)], hit: hitFrom(obj, 0.05) };
    e.update = () => screens.forEach((s, i) => { s.material.emissiveIntensity = 0.6 + Math.sin(level.time * 9 + i * 2) * 0.1 + Math.random() * 0.15; });
    e.interact = { prompt: () => spec.label || 'Watch the monitors', use: (g) => { g.surveillance.openFeeds(spec.cams, e); act(level, spec.onUse); } };
    return e;
  },

  keypad(level, spec) {
    const obj = buildProp(spec.model || 'keypad');
    place(level, spec, obj, 0.06);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.15) };
    const solved = () => level.state.solved.includes(spec.id);
    e.interact = {
      prompt: () => (solved() ? null : spec.label || 'Use keypad'),
      use: (g) => g.ui.openKeypad(spec.title || 'Keypad', spec.code.length, (code) => {
        if (code === spec.code) {
          level.state.solved.push(spec.id);
          if (spec.flag) g.setFlag(spec.flag);
          g.audio.play('success', { pos: obj.position });
          act(level, spec.onSolve);
          return true;
        }
        g.audio.play('error', { pos: obj.position });
        g.emitNoise(obj.position.x, obj.position.z, 3, 'keypad');
        g.director.record('wrongCode');
        return false;
      }),
    };
    return e;
  },

  reader(level, spec) {
    const obj = buildProp('card_reader');
    place(level, spec, obj, 0.06);
    level.root.add(obj);
    let led; obj.traverse((o) => { if (o.userData.led) { o.material = o.material.clone(); led = o; } });
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.15) };
    const done = () => level.state.solved.includes(spec.id);
    const setLed = () => { if (led) { led.material.emissive.setHex(done() ? 0x22ff44 : 0xff2222); } };
    setLed();
    e.interact = {
      prompt: (g) => (done() ? null : g.inventory.has(spec.card) ? `Swipe ${ITEMS[spec.card].name}` : 'Card reader'),
      use: (g) => {
        if (!g.inventory.has(spec.card)) { g.audio.play('error', { pos: obj.position }); g.ui.thought(spec.msg || 'It needs a card.'); return; }
        if (spec.requiresFlag && !g.flag(spec.requiresFlag)) { g.audio.play('error', { pos: obj.position }); g.ui.thought(spec.flagMsg || 'No power.'); return; }
        level.state.solved.push(spec.id);
        g.audio.play('success', { pos: obj.position });
        setLed();
        if (spec.door) { const d = level.get(spec.door); d?.unlock(); d?.setOpen(true); }
        if (spec.flag) g.setFlag(spec.flag);
        act(level, spec.onUse);
      },
    };
    return e;
  },

  lever(level, spec) {
    const obj = buildProp(spec.model || 'lever');
    place(level, spec, obj, 0.14);
    level.root.add(obj);
    const arm = obj.getObjectByName('arm');
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.15) };
    const done = () => level.state.solved.includes(spec.id);
    if (done() && arm) arm.rotation.x = -0.6;
    e.interact = {
      prompt: (g) => (done() && !spec.repeat ? null : spec.label || 'Pull lever'),
      use: (g) => {
        if (spec.requiresFlag && !g.flag(spec.requiresFlag)) { g.audio.play('clunk', { pos: obj.position, vol: 0.4 }); g.ui.thought(spec.flagMsg || 'It won\'t budge.'); return; }
        if (!spec.repeat) level.state.solved.push(spec.id);
        if (arm) arm.rotation.x = -0.6;
        g.audio.play('clunk', { pos: obj.position });
        g.emitNoise(obj.position.x, obj.position.z, 6, 'lever');
        act(level, spec.action, e);
      },
    };
    return e;
  },

  socket(level, spec) {
    const obj = buildProp(spec.model || 'valve_socket');
    place(level, spec, obj, 0.4);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), colliders: [level.colliderFromObject(obj, 0.02)], hit: hitFrom(obj, 0.12) };
    const done = () => level.state.solved.includes(spec.id);
    let wheel = null;
    const showWheel = () => { if (!wheel) { wheel = buildItemModel(ITEMS[spec.requires].model, ITEMS[spec.requires].color); wheel.scale.setScalar(2.4); wheel.position.set(0, 1.0, 0.3); wheel.rotation.x = Math.PI / 2; obj.add(wheel); e.wheel = wheel; } };
    if (done() && spec.showItem) showWheel();
    e.interact = {
      prompt: (g) => (done() ? null : g.inventory.has(spec.requires) ? `Use ${ITEMS[spec.requires].name}` : spec.label || 'Examine'),
      use: (g) => {
        if (!g.inventory.has(spec.requires)) { g.ui.thought(spec.msg || 'Something is missing here.'); return; }
        level.state.solved.push(spec.id);
        if (spec.consume !== false) g.inventory.remove(spec.requires);
        if (spec.showItem) showWheel();
        g.audio.play('clunk', { pos: obj.position });
        if (spec.flag) g.setFlag(spec.flag);
        act(level, spec.action, e);
      },
    };
    e.update = () => { if (wheel && e.spin) wheel.rotation.z += 0.05; };
    return e;
  },

  panel(level, spec) {
    const obj = buildProp(spec.model || 'junction_box', spec);
    place(level, spec, obj, PROP_DEPTH[spec.model || 'junction_box'] ?? 0.2);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.12) };
    if (spec.solid) e.colliders = [level.colliderFromObject(obj, 0.02)];
    e.interact = {
      prompt: (g) => (spec.oneShot && level.state.solved.includes(spec.id) ? null : spec.label || 'Use panel'),
      use: (g) => act(level, spec.action, e),
    };
    return e;
  },

  plate(level, spec) {
    const obj = buildProp('plate', spec);
    place(level, spec, obj);
    level.root.add(obj);
    const pad = obj.getObjectByName('pad');
    const e = { obj, cells: cellIdx(level, spec), pressed: false, cool: 0, symbol: spec.symbol };
    e.update = (dt) => {
      e.cool -= dt;
      const p = level.game.player;
      const on = !p.hidden && Math.abs(p.pos.x - obj.position.x) < 0.65 && Math.abs(p.pos.z - obj.position.z) < 0.65;
      if (on && !e.pressed) {
        if (spec.trap && p.crouching) { if (!e.warned) { e.warned = true; level.game.ui.thought('The plate shifts under me, but it holds. Slowly…'); } return; }
        e.pressed = true;
        pad.position.y = 0.0;
        level.game.audio.play('plate', { pos: obj.position });
        if (e.cool <= 0) { e.cool = 1; act(level, spec.action || 'onPlate', e); }
      } else if (!on && e.pressed) { e.pressed = false; pad.position.y = 0.03; }
    };
    return e;
  },

  stairs(level, spec) {
    const g = new THREE.Group();
    place(level, spec, g);
    level.root.add(g);
    // simple stair visual: dark descending steps
    const m = surfaceMaterial('wood_dark', { bump: 0.3 });
    for (let i = 0; i < 5; i++) box(g, level.S * 0.8, 0.05, 0.3, m, 0, 0.02 + (spec.up ? i * 0.2 : -i * 0.03), -0.5 + i * 0.25);
    const e = { obj: g, cells: cellIdx(level, spec), hit: new THREE.Box3().setFromCenterAndSize(g.position.clone().setY(0.8), new THREE.Vector3(level.S, 1.6, level.S)) };
    e.interact = {
      prompt: () => spec.label || (spec.up ? 'Go upstairs' : 'Go down the stairs'),
      use: (g2) => g2.teleport(spec.to, spec.yaw ?? 0, true),
    };
    return e;
  },

  exit(level, spec) {
    const g = new THREE.Group();
    place(level, spec, g, PROP_DEPTH[spec.model] ?? 0.5);
    if (spec.model) { const m = buildProp(spec.model); g.add(m); }
    level.root.add(g);
    const e = { obj: g, cells: cellIdx(level, spec), hit: new THREE.Box3().setFromCenterAndSize(g.position.clone().setY(0.6), new THREE.Vector3(level.S * 0.8, 1.4, level.S * 0.8)) };
    if (spec.model) e.colliders = [level.colliderFromObject(g, 0)];
    e.interact = {
      prompt: (g2) => spec.label || 'Go',
      use: (g2) => {
        if (spec.requiresFlag && !g2.flag(spec.requiresFlag)) { g2.ui.thought(spec.flagMsg || 'Not yet.'); return; }
        if (spec.requires && !g2.inventory.has(spec.requires)) { g2.ui.thought(spec.msg || 'I need something.'); return; }
        if (spec.action) act(level, spec.action, e);
        else g2.levels.goto(spec.to);
      },
    };
    return e;
  },

  sign(level, spec) {
    const t = textTexture(spec.text, { w: spec.w || 512, h: spec.h || 256, bg: spec.bg ?? '#1b1a18', fg: spec.fg || '#d9d3c4', font: spec.font || 'bold 56px Georgia' });
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, transparent: !spec.bg && spec.bg !== undefined });
    if (spec.glow) { mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = t; mat.emissiveIntensity = spec.glow; }
    const p = new THREE.Mesh(new THREE.PlaneGeometry(spec.size?.[0] || 1.6, spec.size?.[1] || 0.8), mat);
    const g = new THREE.Group(); g.add(p);
    place(level, spec, g, 0.02);
    g.position.y = spec.y ?? 2;
    if (spec.floor) { p.rotation.x = -Math.PI / 2; g.position.y = 0.02; }
    level.root.add(g);
    return { obj: g, cells: cellIdx(level, spec) };
  },

  mover(level, spec) {
    const S = level.S;
    const h = spec.height || level.H;
    const { x, z } = level.center(spec.at[0], spec.at[1]);
    const mesh = new THREE.Mesh(level.wallGeometry(h), surfaceMaterial(spec.mat || level.zone(spec.at[0], spec.at[1]).wall || level.def.wall || 'concrete', { bump: 0.8 }));
    mesh.castShadow = mesh.receiveShadow = true;
    const g = new THREE.Group(); g.add(mesh); mesh.position.y = h / 2;
    g.position.set(x, 0, z);
    level.root.add(g);
    const col = level.addCollider({ minX: x - S / 2, maxX: x + S / 2, minZ: z - S / 2, maxZ: z + S / 2, minY: 0, maxY: h });
    const e = { obj: g, cells: cellIdx(level, spec), colliders: [col], up: spec.up !== false, t: spec.up !== false ? 1 : 0, group: spec.group, cell: spec.at };
    level.registerCellEntity(e);
    e.blocksPlayerPath = () => e.up;
    const apply = () => {
      g.position.y = -(1 - e.t) * (h - 0.03);
      col.enabled = e.t > 0.35;
      g.visible = e.t > 0.01;
      level.setBlocking(e, e.up, e.up);
    };
    apply();
    e.set = (up, silent) => {
      if (e.up === up) return;
      e.up = up;
      level.state.movers[`${spec.at[0]},${spec.at[1]}`] = up;
      level.setBlocking(e, up, up);
      if (!silent) level.game.audio.play('grind', { pos: { x, y: 1, z }, ref: 4 });
    };
    e.update = (dt) => {
      const target = e.up ? 1 : 0;
      if (e.t === target) return;
      // don't crush the player: hold if they're standing in it
      if (e.up && e.t < 0.4) {
        const p = level.game.player.pos;
        if (Math.abs(p.x - x) < S / 2 + 0.3 && Math.abs(p.z - z) < S / 2 + 0.3) return;
      }
      e.t += Math.sign(target - e.t) * dt * 0.45;
      if (Math.abs(e.t - target) < 0.01) e.t = target;
      apply();
      if (Math.random() < 0.3) g.position.x = x + (Math.random() - 0.5) * 0.02;
    };
    return e;
  },

  trap(level, spec) {
    const obj = buildProp('tripwire');
    place(level, spec, obj);
    if (spec.rot2) obj.rotation.y = spec.rot2;
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), armed: true };
    e.update = () => {
      if (!e.armed) return;
      const p = level.game.player;
      if (p.hidden) return;
      if (Math.abs(p.pos.x - obj.position.x) < 0.7 && Math.abs(p.pos.z - obj.position.z) < 0.7) {
        if (p.crouching && p.speedNow < 1.4) { if (!e.warned) { e.warned = true; level.game.ui.thought('Wire. Tin cans. I step over it carefully.'); } return; }
        e.armed = false;
        level.game.audio.play('clatter', { pos: obj.position });
        level.game.emitNoise(obj.position.x, obj.position.z, 22, 'trap', true);
        level.game.director.record('trapSprung');
        obj.rotation.z = 0.3;
        setTimeout(() => level.removeEntity(e), 8000);
      }
    };
    return e;
  },

  steam(level, spec) {
    const obj = buildProp('steam_vent');
    place(level, spec, obj);
    level.root.add(obj);
    const { x, z } = level.center(spec.at[0], spec.at[1]);
    const S = level.S;
    const puff = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x9a9a9a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    puff.position.set(x, 1.6, z); level.root.add(puff);
    const col = level.addCollider({ minX: x - S / 2, maxX: x + S / 2, minZ: z - S / 2, maxZ: z + S / 2, minY: 0, maxY: 3, enabled: false });
    const e = { obj, cells: cellIdx(level, spec), colliders: [col], t: spec.phase || 0, period: spec.period || 5, dur: spec.dur || 2.2, on: false };
    e.update = (dt) => {
      e.t += dt;
      const ph = e.t % e.period;
      const on = ph < e.dur;
      if (on && !e.on) {
        level.game.audio.play('steam', { pos: { x, y: 1, z } });
        const p = level.game.player.pos;
        if (Math.abs(p.x - x) < S / 2 && Math.abs(p.z - z) < S / 2) level.game.player.scald(x, z);
      }
      e.on = on;
      col.enabled = on;
      puff.material.opacity = on ? 0.22 + Math.random() * 0.08 : Math.max(0, puff.material.opacity - dt * 0.5); puff.visible = puff.material.opacity > 0.01;
      puff.rotation.y += dt;
    };
    return e;
  },

  silhouette(level, spec) {
    const obj = buildSilhouette(spec.sitting);
    place(level, spec, obj);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec) };
    if (spec.flag) { e.update = () => { obj.visible = !level.game.flag(spec.flag); }; }
    return e;
  },

  intercom(level, spec) {
    const obj = buildProp('intercom');
    place(level, spec, obj, 0.07);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.2) };
    e.interact = { prompt: () => spec.label || 'Press the intercom', use: () => act(level, spec.action, e) };
    return e;
  },

  hatch(level, spec) {
    const obj = buildProp('hatch');
    place(level, spec, obj);
    level.root.add(obj);
    const e = { obj, cells: cellIdx(level, spec), hit: hitFrom(obj, 0.3) };
    e.interact = { prompt: () => spec.label || 'Open the hatch', use: () => act(level, spec.action, e) };
    return e;
  },

  light(level, spec) { return null; },
};

function frontOfVec(obj, d) {
  return new THREE.Vector3(0, 0, d).applyAxisAngle(new THREE.Vector3(0, 1, 0), obj.rotation.y);
}
