import * as THREE from 'three';
import { surfaceMaterial } from './Textures.js';
import { createEntity } from './Entities.js';
import { M } from './Props.js';

// Cell kinds
export const FLOOR = 0, WALL = 1, VOID = 2, VENT = 3;
const TEX_WORLD = 2; // a texture tile covers 2m

// A level is a tile grid (ASCII map) + zones (materials, lights, surfaces) + entities + scripts.
export class Level {
  constructor(game, def) {
    this.game = game;
    this.def = def;
    this.id = def.id;
    this.S = def.cell || 2;
    this.H = def.wallHeight || 3;
    this.ventH = def.ventHeight || 0.95;
    this.root = new THREE.Group();
    this.root.name = 'level:' + def.id;
    this.entities = [];
    this.byId = new Map();
    this.triggers = (def.triggers || []).map((t) => ({ ...t, fired: false, inside: false }));
    this.time = 0;
    this.flickers = [];
    this.updaters = [];
    this.lights = [];
    const ls = game.session.levelState;
    this.state = ls[def.id] || (ls[def.id] = { picked: [], searched: [], opened: [], unlocked: [], solved: [], disabled: [], fired: [], movers: {}, vars: {} });
    for (const t of this.triggers) if (t.once !== false && this.state.fired.includes(t.id)) t.fired = true;
    this.parse();
  }

  // ---------------- grid ----------------
  parse() {
    const rows = this.def.map;
    this.h = rows.length;
    this.w = Math.max(...rows.map((r) => r.length));
    const n = this.w * this.h;
    this.kind = new Uint8Array(n).fill(VOID);
    this.zoneOf = new Int16Array(n).fill(-1);
    this.navBlock = new Uint8Array(n);
    this.sightBlock = new Uint8Array(n);
    this.colGrid = Array.from({ length: n }, () => null);
    this.specs = [];
    const legend = this.def.legend || {};
    for (let z = 0; z < this.h; z++) {
      const row = rows[z];
      for (let x = 0; x < this.w; x++) {
        const ch = row[x] ?? ' ';
        const i = this.idx(x, z);
        if (ch === '#') this.kind[i] = WALL;
        else if (ch === ' ') this.kind[i] = VOID;
        else if (ch === '=') this.kind[i] = VENT;
        else {
          this.kind[i] = FLOOR;
          if (ch !== '.' && legend[ch]) {
            // doors may span several cells: extend the neighbouring spec with the same char
            if (legend[ch].t === 'door') {
              const prev = this.specs.find((s) => s._ch === ch && s.cells && s.cells.some(([px, pz]) => (px === x - 1 && pz === z) || (px === x && pz === z - 1)));
              if (prev) { prev.cells.push([x, z]); continue; }
            }
            const spec = typeof legend[ch] === 'function' ? legend[ch](x, z) : { ...legend[ch] };
            spec.at = [x, z];
            spec._ch = ch;
            if (spec.t === 'door') spec.cells = [[x, z]];
            if (spec.id && this.specs.some((s) => s.id === spec.id)) spec.id = spec.id + '_' + x + '_' + z;
            this.specs.push(spec);
          }
        }
      }
    }
    // zones
    (this.def.zones || []).forEach((zn, zi) => {
      const [x0, z0, x1, z1] = zn.rect;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (this.inBounds(x, z)) this.zoneOf[this.idx(x, z)] = zi;
    });
    // movers convert cells to floor (dynamic walls)
    this.moverCells = new Set();
    for (const m of this.def.movers || []) {
      for (const [x, z] of m.cells) { const i = this.idx(x, z); this.kind[i] = FLOOR; this.moverCells.add(i); }
    }
    // explicit entities
    for (const e of this.def.entities || []) {
      const sp = { ...e };
      if (sp.pos && !sp.at) sp.at = this.toCell(sp.pos[0], sp.pos[1]);
      this.specs.push(sp);
    }
    // nav links (stairs etc)
    this.links = new Map();
    for (const [ax, az, bx, bz] of this.def.links || []) {
      const a = this.idx(ax, az), b = this.idx(bx, bz);
      if (!this.links.has(a)) this.links.set(a, []);
      if (!this.links.has(b)) this.links.set(b, []);
      this.links.get(a).push(b); this.links.get(b).push(a);
    }
  }

  idx(x, z) { return z * this.w + x; }
  inBounds(x, z) { return x >= 0 && z >= 0 && x < this.w && z < this.h; }
  toCell(x, z) { return [Math.floor(x / this.S), Math.floor(z / this.S)]; }
  center(cx, cz) { return { x: (cx + 0.5) * this.S, z: (cz + 0.5) * this.S }; }
  zone(cx, cz) {
    if (!this.inBounds(cx, cz)) return this.def.defaultZone || {};
    const zi = this.zoneOf[this.idx(cx, cz)];
    return zi >= 0 ? this.def.zones[zi] : (this.def.defaultZone || {});
  }
  zoneAt(x, z) { const [cx, cz] = this.toCell(x, z); return this.zone(cx, cz); }
  isSolidCell(cx, cz) {
    if (!this.inBounds(cx, cz)) return true;
    const k = this.kind[this.idx(cx, cz)];
    return k === WALL || k === VOID;
  }

  // ---------------- building ----------------
  build() {
    const def = this.def;
    const env = def.env || {};
    const scene = this.game.engine.scene;
    scene.background = new THREE.Color(env.bg ?? 0x000000);
    scene.fog = env.fog ? new THREE.FogExp2(env.fog[0], env.fog[1]) : null;
    const amb = new THREE.AmbientLight(env.ambient?.[0] ?? 0x404050, env.ambient?.[1] ?? 0.25);
    this.root.add(amb);
    this.ambientLight = amb;
    if (env.hemi) { const h = new THREE.HemisphereLight(env.hemi[0], env.hemi[1], env.hemi[2]); this.root.add(h); }
    if (env.moon) {
      const d = new THREE.DirectionalLight(env.moon[0], env.moon[1]);
      d.position.set(this.w * this.S * 0.3, 60, -40); d.target.position.set(this.w * this.S * 0.5, 0, this.h * this.S * 0.5);
      this.root.add(d, d.target);
    }
    if (env.sky) this.buildSky(env);
    this.buildGeometry();
    this.buildLights();
    for (const spec of this.specs) {
      const e = createEntity(this, spec);
      if (e) this.addEntity(e);
    }
    for (const m of def.movers || []) {
      for (const [x, z] of m.cells) {
        const st = this.state.movers[`${x},${z}`];
        const up = st !== undefined ? st : m.up !== false;
        const e = createEntity(this, { t: 'mover', at: [x, z], up, group: m.group, mat: m.mat, height: m.height });
        this.addEntity(e);
      }
    }
    this.scatterDebris();
    this.root.updateMatrixWorld(true);
    this.batchStatic();
  }

  // litter: paper, cans, grit on empty floor cells so spaces don't look freshly mopped
  scatterDebris() {
    const density = this.def.debris;
    if (!density) return;
    let seed = 991;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const step = Math.max(1, Math.round(1.5 / this.S));
    for (let z = 1; z < this.h - 1; z += step) for (let x = 1; x < this.w - 1; x += step) {
      if (rnd() > density) continue;
      const i = this.idx(x, z);
      if (this.kind[i] !== FLOOR || this.colGrid[i]?.length || this.cellEnts?.get(i) || this.moverCells.has(i)) continue;
      const c = this.center(x, z);
      const e = createEntity(this, { t: 'prop', model: 'debris', pos: [c.x + (rnd() - 0.5) * this.S * 0.5, c.z + (rnd() - 0.5) * this.S * 0.5], rot: rnd() * 360, solid: false, at: [x, z] });
      if (e) this.addEntity(e);
    }
  }

  // Merge every static furniture mesh that shares a material into one draw call.
  batchStatic() {
    const STATIC = new Set(['prop', 'container', 'hide', 'note', 'staffdoor', 'intercom', 'keypad', 'recorder', 'monitor', 'stairs', 'exit', 'sign']);
    const SKIP = new Set(['floodlight', 'water_tower', 'neon_sign', 'tv', 'elevator']);
    const buckets = new Map();
    const victims = [];
    const nm = new THREE.Matrix3();
    const v = new THREE.Vector3();
    for (const e of this.entities) {
      if (!STATIC.has(e.type) || !e.obj || SKIP.has(e.spec?.model) || e.spec?.dynamic) continue;
      e.obj.updateMatrixWorld(true);
      e.obj.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.layers.mask !== 1 || o.userData.screen || o.userData.keep) return;
        const mat = o.material;
        if (Array.isArray(mat)) return;
        let b = buckets.get(mat);
        if (!b) { b = { pos: [], nor: [], uv: [] }; buckets.set(mat, b); }
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
        nm.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); b.pos.push(v.x, v.y, v.z);
          if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.nor.push(v.x, v.y, v.z); } else b.nor.push(0, 1, 0);
          if (U) b.uv.push(U.getX(i), U.getY(i)); else b.uv.push(0, 0);
        }
        if (geo !== o.geometry) geo.dispose();
        victims.push(o);
      });
    }
    // light fixtures (bulbs, shades, cords) are static too
    for (const o of this.root.children) {
      if (!o.isMesh || !o.userData.fixture) continue;
      o.updateMatrixWorld(true);
      const mat = o.material;
      let b = buckets.get(mat);
      if (!b) { b = { pos: [], nor: [], uv: [] }; buckets.set(mat, b); }
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); b.pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.nor.push(v.x, v.y, v.z);
        b.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      }
      victims.push(o);
    }
    for (const o of victims) o.parent.remove(o);
    for (const [mat, b] of buckets) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
    }
  }

  addEntity(e) {
    this.entities.push(e);
    if (e.id) this.byId.set(e.id, e);
    if (e.obj && !e.obj.parent) this.root.add(e.obj);
    if (e.update) this.updaters.push(e);
    return e;
  }

  removeEntity(e) {
    const i = this.entities.indexOf(e);
    if (i >= 0) this.entities.splice(i, 1);
    const u = this.updaters.indexOf(e);
    if (u >= 0) this.updaters.splice(u, 1);
    if (e.obj) this.root.remove(e.obj);
    for (const c of e.colliders || []) this.removeCollider(c);
    if (e.cells) this.setBlocking(e, false, false);
    if (e.id) this.byId.delete(e.id);
  }

  get(id) { return this.byId.get(id); }

  wallGeometry(h) {
    this._wg ||= new Map();
    if (this._wg.has(h)) return this._wg.get(h);
    const S = this.S;
    const g = new THREE.BoxGeometry(S, h, S);
    this._wg.set(h, g);
    const uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const side = f !== 2 && f !== 3;
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, uv.getX(i) * (S / TEX_WORLD), uv.getY(i) * ((side ? h : S) / TEX_WORLD));
      }
    }
    return g;
  }

  buildGeometry() {
    const S = this.S, H = this.H;
    const def = this.def;
    const wallFaces = new Map(), floorQuads = new Map(), ceilQuads = new Map(), trims = new Map();
    const wh = (x, z) => (def.wallHeightAt ? def.wallHeightAt(x, z) : H);
    const kindAt = (x, z) => (this.inBounds(x, z) ? this.kind[this.idx(x, z)] : VOID);
    const indoor = (zn) => !!(zn.ceil !== undefined ? zn.ceil : def.ceil);
    for (let z = 0; z < this.h; z++) for (let x = 0; x < this.w; x++) {
      const i = this.idx(x, z), k = this.kind[i];
      const zn = this.zone(x, z);
      if (k === WALL || k === VENT) {
        const h = wh(x, z);
        const y0self = k === VENT ? this.ventH : 0;
        let any = false;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nk = kindAt(x + dx, z + dz);
          let a = null, b = null, mat = null, nz = null;
          if (nk === FLOOR) { a = y0self; b = h; nz = this.zone(x + dx, z + dz); mat = nz.wall || (this.zoneOf[i] >= 0 ? zn.wall : null) || def.wall || 'plaster'; }
          else if (nk === VENT && k === WALL) { a = 0; b = this.ventH; mat = 'metal_panel'; }
          else if (nk === WALL || nk === VENT) { const hn = wh(x + dx, z + dz); if (hn < h - 0.01) { a = hn; b = h; mat = zn.wall || def.wall || 'plaster'; } }
          if (a === null || b <= a) continue;
          any = true;
          this.pushWall(wallFaces, mat, x, z, dx, dz, a, b, 0);
          // skirting board + cornice for furnished interiors
          const tz = nz && nk === FLOOR ? nz : null;
          if (tz && indoor(tz) && (tz.trim ?? def.trim)) {
            const tk = tz.trim ?? def.trim;
            const top = tz.ceilH || H;
            this.pushWall(trims, tk, x, z, dx, dz, 0, 0.12, 0.018);
            this.pushLip(trims, tk, x, z, dx, dz, 0.12, 0.018, true);
            this.pushWall(trims, tk, x, z, dx, dz, top - 0.1, top, 0.03);
            this.pushLip(trims, tk, x, z, dx, dz, top - 0.1, 0.03, false);
          }
        }
        if (any || k === VENT) this.pushQuad(wallFaces, zn.wall || def.wall || 'plaster', x, z, h, false, true);
        if (k === VENT) {
          this.pushQuad(floorQuads, 'metal_panel', x, z, 0.001, false);
          this.pushQuad(ceilQuads, 'metal_panel', x, z, this.ventH - 0.001, true);
        }
      } else if (k === FLOOR) {
        this.pushQuad(floorQuads, zn.floor || def.floor || 'concrete_floor', x, z, 0, false);
        const ceil = zn.ceil !== undefined ? zn.ceil : def.ceil;
        if (ceil) this.pushQuad(ceilQuads, ceil, x, z, zn.ceilH || H, true);
      }
    }
    const mk = (map, opts, shadow) => {
      for (const [key, arr] of map) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(arr.pos, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(arr.nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(arr.uv, 2));
        geo.setIndex(arr.ind);
        geo.computeBoundingSphere();
        const mat = surfaceMaterial(key, { ...opts, roughness: key.includes('tile') ? 0.5 : opts.roughness ?? 0.92 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        mesh.castShadow = !!shadow;
        this.root.add(mesh);
      }
    };
    mk(wallFaces, { bump: 0.8 }, true);
    mk(floorQuads, { bump: 0.6 });
    mk(ceilQuads, { bump: 0.3 });
    mk(trims, { bump: 0.2, roughness: 0.6 }, false);
  }

  // vertical face on side (dx,dz) of wall cell (x,z), from y a..b, pushed out by `off`
  pushWall(map, key, x, z, dx, dz, a, b, off) {
    if (!map.has(key)) map.set(key, { pos: [], nor: [], uv: [], ind: [] });
    const m = map.get(key), S = this.S, T = TEX_WORLD;
    let ax, az, bx, bz;
    if (dx !== 0) { const X = (dx > 0 ? (x + 1) * S : x * S) + dx * off; ax = bx = X; az = dz; az = dx > 0 ? (z + 1) * S : z * S; bz = dx > 0 ? z * S : (z + 1) * S; }
    else { const Z = (dz > 0 ? (z + 1) * S : z * S) + dz * off; az = bz = Z; ax = dz > 0 ? x * S : (x + 1) * S; bx = dz > 0 ? (x + 1) * S : x * S; }
    if (off) { // extend trims slightly so corners meet
      const ex = Math.sign(bx - ax) * off, ez = Math.sign(bz - az) * off;
      ax -= ex; az -= ez; bx += ex; bz += ez;
    }
    const base = m.pos.length / 3;
    m.pos.push(ax, a, az, bx, a, bz, bx, b, bz, ax, b, az);
    for (let k = 0; k < 4; k++) m.nor.push(dx, 0, dz);
    const tu = dz, tw = -dx; // tangent (nz, -nx)
    const ua = (ax * tu + az * tw) / T, ub = (bx * tu + bz * tw) / T;
    m.uv.push(ua, a / T, ub, a / T, ub, b / T, ua, b / T);
    m.ind.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // horizontal strip on top (up=true) or underside of a trim
  pushLip(map, key, x, z, dx, dz, y, off, up) {
    const m = map.get(key), S = this.S;
    let x0, x1, z0, z1;
    if (dx !== 0) { const X = dx > 0 ? (x + 1) * S : x * S; x0 = Math.min(X, X + dx * off); x1 = Math.max(X, X + dx * off); z0 = z * S - off; z1 = (z + 1) * S + off; }
    else { const Z = dz > 0 ? (z + 1) * S : z * S; z0 = Math.min(Z, Z + dz * off); z1 = Math.max(Z, Z + dz * off); x0 = x * S - off; x1 = (x + 1) * S + off; }
    const base = m.pos.length / 3;
    m.pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    for (let k = 0; k < 4; k++) m.nor.push(0, up ? 1 : -1, 0);
    m.uv.push(0, 0, 0.05, 0, 0.05, 0.05, 0, 0.05);
    if (up) m.ind.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else m.ind.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  pushQuad(map, key, x, z, y, down, top) {
    if (!map.has(key)) map.set(key, { pos: [], nor: [], uv: [], ind: [] });
    const a = map.get(key), S = this.S;
    const base = a.pos.length / 3;
    const x0 = x * S, x1 = x0 + S, z0 = z * S, z1 = z0 + S;
    a.pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
    const ny = down ? -1 : 1;
    for (let k = 0; k < 4; k++) a.nor.push(0, ny, 0);
    const t = TEX_WORLD;
    a.uv.push(x0 / t, z0 / t, x1 / t, z0 / t, x1 / t, z1 / t, x0 / t, z1 / t);
    if (down) a.ind.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else a.ind.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }

  buildLights() {
    const S = this.S;
    const all = [];
    (this.def.zones || []).forEach((zn) => (zn.lights || []).forEach((l) => all.push(l)));
    for (const l of this.def.lights || []) all.push(l);
    for (const l of all) {
      const [cx, cz] = l.at || this.toCell(l.pos[0], l.pos[1]);
      const x = l.pos ? l.pos[0] : (cx + 0.5) * S + (l.off?.[0] || 0), z = l.pos ? l.pos[1] : (cz + 0.5) * S + (l.off?.[1] || 0);
      const y = l.y ?? this.H - 0.25;
      const light = new THREE.PointLight(l.color ?? 0xffd9a0, (l.intensity ?? 6) * (this.def.lightScale ?? 6), (l.dist ?? 9) * 1.3, l.decay ?? 1.6);
      light.position.set(x, y, z);
      this.root.add(light);
      const zn = this.zone(cx, cz);
      const outdoor = !(zn.ceil ?? this.def.ceil);
      if (l.fixture !== false && outdoor) {
        // street-lamp style post for open-air areas
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, y + 0.3, 6), M(0x2a2a28, 0.6, 0.6));
        post.position.set(x - 0.5, (y + 0.3) / 2, z); post.castShadow = true; post.userData.fixture = true;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), M(0x2a2a28, 0.6, 0.6));
        arm.position.set(x - 0.22, y + 0.28, z); arm.userData.fixture = true;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 10, 1, true), M(0x1a1a18, 0.7, 0.4));
        head.position.set(x, y + 0.2, z); head.material.side = THREE.DoubleSide; head.userData.fixture = true;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), M(0x222222, 0.4, 0, l.color ?? 0xffd9a0, 2.2));
        bulb.position.set(x, y + 0.1, z);
        this.root.add(post, arm, head, bulb);
        light.userData.bulb = bulb;
      } else if (l.fixture !== false) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M(0x222222, 0.4, 0, l.color ?? 0xffd9a0, 2.2));
        bulb.position.set(x, y + 0.08, z);
        this.root.add(bulb);
        if (l.shade !== false && y > 2) {
          const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 14, 1, true), M(0x2a2620, 0.8, 0.2));
          shade.position.set(x, y + 0.18, z); shade.material.side = THREE.DoubleSide;
          shade.userData.fixture = true;
          this.root.add(shade);
          const top = zn.ceilH || this.H;
          const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Math.max(0.05, top - y - 0.2), 4), M(0x111111));
          cord.position.set(x, y + 0.2 + (top - y - 0.2) / 2, z);
          cord.userData.fixture = true;
          this.root.add(cord);
        }
        light.userData.bulb = bulb;
      }
      light.userData.base = light.intensity;
      light.userData.tag = l.tag;
      this.lights.push(light);
      if (l.flicker) this.flickers.push({ light, rate: l.flicker, t: Math.random() * 10 });
    }
  }

  setLightsByTag(tag, on, color) {
    for (const l of this.lights) {
      if (l.userData.tag !== tag) continue;
      l.intensity = on ? l.userData.base : 0;
      if (color !== undefined) l.color.setHex(color);
      if (l.userData.bulb) l.userData.bulb.visible = on;
    }
  }

  buildSky(env) {
    const geo = new THREE.SphereGeometry(300, 24, 16);
    const top = new THREE.Color(env.skyTop ?? 0x05070d), bot = new THREE.Color(env.skyBottom ?? 0x1a1d24);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: top }, bot: { value: bot }, time: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 bot; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
        void main(){ float t = clamp(vP.y*1.4+0.15,0.0,1.0); vec3 c = mix(bot, top, t);
          vec3 q = floor(vP*220.0); float s = step(0.9975, h(q)) * smoothstep(0.05,0.4,vP.y);
          c += vec3(s*0.7); gl_FragColor = vec4(c,1.0); }`,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.position.set(this.w * this.S / 2, 0, this.h * this.S / 2);
    sky.renderOrder = -1;
    this.root.add(sky);
    if (env.moonDisc) {
      const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 24), new THREE.MeshBasicMaterial({ color: 0xd8d6c8, fog: false }));
      moon.position.set(this.w * this.S * 0.3, 140, -180);
      moon.lookAt(this.w * this.S / 2, 0, this.h * this.S / 2);
      this.root.add(moon);
    }
    this.sky = sky;
  }

  // ---------------- colliders ----------------
  // box: {minX,maxX,minZ,maxZ,minY,maxY,enabled}
  addCollider(b) {
    b.enabled = b.enabled !== false;
    const [cx0, cz0] = this.toCell(b.minX, b.minZ), [cx1, cz1] = this.toCell(b.maxX - 1e-4, b.maxZ - 1e-4);
    b.cells = [];
    for (let z = cz0; z <= cz1; z++) for (let x = cx0; x <= cx1; x++) {
      if (!this.inBounds(x, z)) continue;
      const i = this.idx(x, z);
      (this.colGrid[i] || (this.colGrid[i] = [])).push(b);
      b.cells.push(i);
    }
    return b;
  }
  removeCollider(b) {
    for (const i of b.cells || []) { const l = this.colGrid[i]; if (l) { const k = l.indexOf(b); if (k >= 0) l.splice(k, 1); } }
  }
  colliderFromObject(obj, pad = 0, enabled = true) {
    obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj);
    return this.addCollider({ minX: bb.min.x - pad, maxX: bb.max.x + pad, minZ: bb.min.z - pad, maxZ: bb.max.z + pad, minY: bb.min.y, maxY: bb.max.y, enabled });
  }

  // entity blocking contributions for AI nav + sight
  setBlocking(e, nav, sight) {
    const prevN = e._nav || false, prevS = e._sight || false;
    for (const i of e.cells || []) {
      if (prevN !== nav) this.navBlock[i] += nav ? 1 : -1;
      if (prevS !== sight) this.sightBlock[i] += sight ? 1 : -1;
    }
    e._nav = nav; e._sight = sight;
  }

  // Resolve a vertical-cylinder body against walls and colliders.
  collide(pos, r, bodyTop, opts = {}) {
    const S = this.S;
    for (let iter = 0; iter < 3; iter++) {
      const [cx, cz] = this.toCell(pos.x, pos.z);
      const R = Math.max(1, Math.ceil((r + 0.02) / S));
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const x = cx + dx, z = cz + dz;
        let k = VOID;
        if (this.inBounds(x, z)) k = this.kind[this.idx(x, z)];
        if (k === WALL || k === VOID || (k === VENT && bodyTop > this.ventH)) {
          this.pushOut(pos, r, x * S, x * S + S, z * S, z * S + S);
        }
        if (!this.inBounds(x, z)) continue;
        const list = this.colGrid[this.idx(x, z)];
        if (list) for (const b of list) {
          if (!b.enabled) continue;
          if (opts.ignore && opts.ignore.includes(b)) continue;
          if (b.maxY <= 0.25 || b.minY >= bodyTop) continue;
          this.pushOut(pos, r, b.minX, b.maxX, b.minZ, b.maxZ);
        }
      }
    }
    return pos;
  }

  pushOut(p, r, minX, maxX, minZ, maxZ) {
    const nx = Math.max(minX, Math.min(p.x, maxX));
    const nz = Math.max(minZ, Math.min(p.z, maxZ));
    let dx = p.x - nx, dz = p.z - nz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return false;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2), k = (r - d) / d;
      p.x += dx * k; p.z += dz * k;
    } else {
      // centre inside box: push along smallest penetration
      const l = p.x - minX, rr = maxX - p.x, t = p.z - minZ, b = maxZ - p.z;
      const m = Math.min(l, rr, t, b);
      if (m === l) p.x = minX - r; else if (m === rr) p.x = maxX + r; else if (m === t) p.z = minZ - r; else p.z = maxZ + r;
    }
    return true;
  }

  // Is there a body-height obstruction overhead (to stop standing up inside vents)?
  lowCeilingAt(x, z, r) {
    const S = this.S;
    const [cx, cz] = this.toCell(x, z);
    const R = Math.max(1, Math.ceil((r + 0.02) / S));
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const X = cx + dx, Z = cz + dz;
      if (!this.inBounds(X, Z) || this.kind[this.idx(X, Z)] !== VENT) continue;
      const nx = Math.max(X * S, Math.min(x, X * S + S)), nz = Math.max(Z * S, Math.min(z, Z * S + S));
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r) return true;
    }
    return false;
  }

  // ---------------- queries for AI ----------------
  blocksSight(i) { const k = this.kind[i]; return k === WALL || k === VOID || k === VENT || this.sightBlock[i] > 0; }
  navBlocked(i) { return this.kind[i] !== FLOOR || this.navBlock[i] > 0; }

  // Grid DDA line of sight.
  los(x0, z0, x1, z1) {
    const S = this.S;
    let cx = Math.floor(x0 / S), cz = Math.floor(z0 / S);
    const tx = Math.floor(x1 / S), tz = Math.floor(z1 / S);
    const dx = x1 - x0, dz = z1 - z0;
    const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
    const tDX = dx !== 0 ? Math.abs(S / dx) : Infinity, tDZ = dz !== 0 ? Math.abs(S / dz) : Infinity;
    let tMX = dx !== 0 ? ((dx > 0 ? (cx + 1) * S - x0 : x0 - cx * S) / Math.abs(dx)) : Infinity;
    let tMZ = dz !== 0 ? ((dz > 0 ? (cz + 1) * S - z0 : z0 - cz * S) / Math.abs(dz)) : Infinity;
    let guard = 0;
    while (!(cx === tx && cz === tz) && guard++ < 400) {
      if (tMX < tMZ) { tMX += tDX; cx += stepX; } else { tMZ += tDZ; cz += stepZ; }
      if (!this.inBounds(cx, cz)) return false;
      if (this.blocksSight(this.idx(cx, cz))) return false;
    }
    return true;
  }

  nearestOpen(cx, cz, maxR = 4) {
    if (this.inBounds(cx, cz) && !this.navBlocked(this.idx(cx, cz))) return [cx, cz];
    for (let r = 1; r <= maxR; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = cx + dx, z = cz + dz;
      if (this.inBounds(x, z) && !this.navBlocked(this.idx(x, z))) return [x, z];
    }
    return null;
  }

  // A* over the grid (8-way without corner cutting + links).
  findPath(sx, sz, tx, tz, maxNodes = 6000) {
    const s = this.nearestOpen(sx, sz, 2), t = this.nearestOpen(tx, tz, 4);
    if (!s || !t) return null;
    const W = this.w, N = this.w * this.h;
    const start = this.idx(s[0], s[1]), goal = this.idx(t[0], t[1]);
    if (start === goal) return [goal];
    const g = this._g || (this._g = new Float32Array(N));
    const came = this._came || (this._came = new Int32Array(N));
    const stamp = this._stamp || (this._stamp = new Uint32Array(N));
    const closed = this._closed || (this._closed = new Uint32Array(N));
    this._run = (this._run || 0) + 1;
    const run = this._run;
    const heap = [];
    const gx = goal % W, gz = (goal / W) | 0;
    const hfn = (i) => { const x = i % W, z = (i / W) | 0; const dx = Math.abs(x - gx), dz = Math.abs(z - gz); return dx + dz - 0.59 * Math.min(dx, dz); };
    const push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    stamp[start] = run; g[start] = 0; came[start] = -1;
    push(start, hfn(start));
    let count = 0;
    const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];
    while (heap.length && count++ < maxNodes) {
      const [, cur] = pop();
      if (closed[cur] === run) continue;
      closed[cur] = run;
      if (cur === goal) {
        const path = [];
        let c = cur;
        while (c !== -1) { path.push(c); c = came[c]; }
        return path.reverse();
      }
      const cx = cur % W, cz = (cur / W) | 0;
      const relax = (ni, cost) => {
        if (closed[ni] === run) return;
        const ng = g[cur] + cost + (this.navCost ? this.navCost(ni) : 0);
        if (stamp[ni] !== run || ng < g[ni]) { stamp[ni] = run; g[ni] = ng; came[ni] = cur; push(ni, ng + hfn(ni)); }
      };
      for (const [dx, dz, c] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        if (!this.inBounds(nx, nz)) continue;
        const ni = this.idx(nx, nz);
        if (this.navBlocked(ni)) continue;
        if (dx && dz && (this.navBlocked(this.idx(cx + dx, cz)) || this.navBlocked(this.idx(cx, cz + dz)))) continue;
        relax(ni, c);
      }
      const ln = this.links.get(cur);
      if (ln) for (const ni of ln) if (!this.navBlocked(ni)) relax(ni, 2);
    }
    return null;
  }

  // Flood-fill reachability for the player (used so dynamic walls never trap them).
  reachable(fromX, fromZ, targets) {
    const N = this.w * this.h;
    const seen = new Uint8Array(N);
    const start = this.idx(fromX, fromZ);
    const q = [start]; seen[start] = 1;
    const passable = (i) => {
      const k = this.kind[i];
      if (k === VENT) return true;
      if (k !== FLOOR) return false;
      // movers that are up block; locked gates block unless marked as puzzle-openable
      const ents = this.cellEnts?.get(i);
      if (ents) for (const e of ents) if (e.blocksPlayerPath && e.blocksPlayerPath()) return false;
      return true;
    };
    while (q.length) {
      const c = q.pop();
      const x = c % this.w, z = (c / this.w) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!this.inBounds(nx, nz)) continue;
        const ni = this.idx(nx, nz);
        if (seen[ni] || !passable(ni)) continue;
        seen[ni] = 1; q.push(ni);
      }
      const ln = this.links.get(c);
      if (ln) for (const ni of ln) if (!seen[ni]) { seen[ni] = 1; q.push(ni); }
    }
    return targets.every(([x, z]) => seen[this.idx(x, z)]);
  }

  registerCellEntity(e) {
    if (!this.cellEnts) this.cellEnts = new Map();
    for (const i of e.cells) { if (!this.cellEnts.has(i)) this.cellEnts.set(i, []); this.cellEnts.get(i).push(e); }
  }

  // ---------------- runtime ----------------
  update(dt) {
    this.time += dt;
    for (const f of this.flickers) {
      f.t += dt;
      const n = Math.sin(f.t * 13.1) * Math.sin(f.t * 7.3 + 1) * Math.sin(f.t * f.rate);
      const off = n > 0.55 || (Math.sin(f.t * 0.7) > 0.97);
      const base = f.light.userData.base;
      if (f.light.intensity > 0 || base > 0) f.light.intensity = off ? base * 0.08 : base * (0.85 + Math.random() * 0.15);
      if (f.light.userData.bulb) f.light.userData.bulb.visible = !off;
    }
    for (const e of this.updaters) e.update(dt);
    this.updateTriggers();
    this.def.script?.update?.(this, dt);
  }

  updateTriggers() {
    const p = this.game.player.pos;
    const [cx, cz] = this.toCell(p.x, p.z);
    for (const t of this.triggers) {
      if (t.fired) continue;
      const [x0, z0, x1, z1] = t.rect;
      const inside = cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1;
      if (inside && !t.inside) {
        if (t.when && !t.when(this)) { continue; }
        if (t.once !== false) { t.fired = true; this.state.fired.push(t.id); }
        t.onEnter?.(this, this.game);
        if (t.checkpoint && this.game.level === this && this.game.mode === 'playing') this.game.checkpoint(t.checkpoint, { x: p.x, z: p.z, yaw: this.game.player.yaw });
      }
      t.inside = inside;
    }
  }

  dispose() {
    for (const e of this.entities) e.dispose?.();
    this.root.parent?.remove(this.root);
    this.root.traverse((o) => {
      if (o.isInstancedMesh || o.isMesh) {
        o.geometry?.dispose?.();
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (m && !m.userData.shared) { m.map && !m.map.userData.shared && m.map.dispose(); m.dispose(); }
      }
      if (o.isLight && o.shadow?.map) o.shadow.map.dispose();
    });
  }
}
