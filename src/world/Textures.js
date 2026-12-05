import * as THREE from 'three';
import { mulberry32 } from '../core/util.js';

// Every surface in the game is painted procedurally on a canvas at load time.
const cache = new Map();

function canvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')];
}

// Tileable value noise.
function noiseField(size, cells, seed) {
  const r = mulberry32(seed);
  const g = [];
  for (let i = 0; i < cells * cells; i++) g.push(r());
  const at = (x, y) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = (x / size) * cells, fy = (y / size) * cells;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
    out[y * size + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }
  return out;
}

function fbm(size, seed, octaves = 4, base = 4) {
  const out = new Float32Array(size * size);
  let amp = 0.5, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = noiseField(size, base << o, seed + o * 31);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

// Multiply canvas by noise (grime) — tint is [r,g,b] multipliers.
function grime(ctx, size, seed, strength = 0.35, octaves = 5) {
  const n = fbm(size, seed, octaves, 3);
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const k = 1 - strength + n[i] * strength * 1.4;
    d[i * 4] *= k; d[i * 4 + 1] *= k; d[i * 4 + 2] *= k;
  }
  ctx.putImageData(img, 0, 0);
}

function speckle(ctx, size, seed, count, color, maxR = 1.5) {
  const r = mulberry32(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.05 + r() * 0.25;
    ctx.beginPath(); ctx.arc(r() * size, r() * size, r() * maxR + 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function stains(ctx, size, seed, n, color) {
  const r = mulberry32(seed);
  for (let i = 0; i < Math.ceil(n / 3); i++) {
    const x = r() * size, y = r() * size, rad = size * (0.08 + r() * 0.18);
    const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.globalAlpha = 0.06 + r() * 0.1;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.globalAlpha = 1;
}

const PAINTERS = {
  trim_paint(ctx, s) {
    ctx.fillStyle = '#cfc7b3'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 91, 0.25);
  },
  trim_wood(ctx, s) {
    ctx.fillStyle = '#4a3020'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 92, 0.3);
  },
  wallpaper_green(ctx, s) {
    ctx.fillStyle = '#4c5a45'; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += s / 8) { ctx.fillStyle = 'rgba(30,40,25,.35)'; ctx.fillRect(x, 0, s / 32, s); }
    ctx.fillStyle = 'rgba(200,190,150,.12)';
    for (let y = 0; y < s; y += s / 4) for (let x = 0; x < s; x += s / 4) {
      ctx.beginPath(); ctx.ellipse(x + s / 8, y + s / 8, s / 30, s / 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    stains(ctx, s, 3, 10, 'rgba(60,45,20,1)');
    grime(ctx, s, 11, 0.4);
  },
  wallpaper_red(ctx, s) {
    ctx.fillStyle = '#5b2a26'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(210,170,120,.13)'; ctx.lineWidth = 2;
    for (let y = 0; y < s; y += s / 6) for (let x = 0; x < s; x += s / 6) {
      ctx.beginPath(); ctx.moveTo(x + s / 12, y); ctx.lineTo(x + s / 6, y + s / 12); ctx.lineTo(x + s / 12, y + s / 6); ctx.lineTo(x, y + s / 12); ctx.closePath(); ctx.stroke();
    }
    stains(ctx, s, 5, 8, 'rgba(30,10,5,1)');
    grime(ctx, s, 12, 0.45);
  },
  wallpaper_child(ctx, s) {
    ctx.fillStyle = '#7d8fa3'; ctx.fillRect(0, 0, s, s);
    const r = mulberry32(9);
    ctx.fillStyle = 'rgba(240,230,190,.35)';
    for (let i = 0; i < 26; i++) {
      const x = r() * s, y = r() * s, R = 3 + r() * 4;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = k % 2 ? R / 2.2 : R; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      ctx.fill();
    }
    stains(ctx, s, 7, 6, 'rgba(70,60,40,1)');
    grime(ctx, s, 13, 0.35);
  },
  plaster(ctx, s) {
    ctx.fillStyle = '#b3ab9a'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 14, 0.3);
    stains(ctx, s, 9, 6, 'rgba(90,70,40,1)');
  },
  ceiling(ctx, s) {
    ctx.fillStyle = '#9a958a'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 15, 0.35);

  },
  wood_floor(ctx, s) {
    const r = mulberry32(21);
    const plank = s / 6;
    for (let i = 0; i < 6; i++) {
      const base = 70 + r() * 30;
      ctx.fillStyle = `rgb(${base + 25},${base * 0.62},${base * 0.38})`;
      ctx.fillRect(0, i * plank, s, plank);
      for (let k = 0; k < 40; k++) {
        ctx.strokeStyle = `rgba(40,20,10,${0.05 + r() * 0.12})`;
        ctx.beginPath(); const y = i * plank + r() * plank;
        ctx.moveTo(0, y); ctx.bezierCurveTo(s / 3, y + r() * 4 - 2, (2 * s) / 3, y + r() * 4 - 2, s, y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(10,5,0,.7)'; ctx.fillRect(0, i * plank, s, 2);
      const off = r() * s; ctx.fillRect(off, i * plank, 2, plank);
    }
    grime(ctx, s, 22, 0.3);
  },
  carpet(ctx, s) {
    ctx.fillStyle = '#5a3d36'; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 23, 5000, '#2a1a15', 1.2);
    speckle(ctx, s, 24, 2000, '#8a6a5a', 1);
    ctx.strokeStyle = 'rgba(180,140,80,.15)'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, s - 24, s - 24);
    grime(ctx, s, 25, 0.3);
  },
  tile_white(ctx, s) {
    ctx.fillStyle = '#c9c6bc'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#6e6a60';
    const n = 8;
    for (let i = 0; i <= n; i++) { ctx.fillRect(0, (i * s) / n - 1, s, 2); ctx.fillRect((i * s) / n - 1, 0, 2, s); }
    stains(ctx, s, 26, 8, 'rgba(110,90,40,1)');
    grime(ctx, s, 27, 0.3);
  },
  tile_check(ctx, s) {
    const n = 8;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#2a2723' : '#b8b0a0';
      ctx.fillRect((x * s) / n, (y * s) / n, s / n, s / n);
    }
    grime(ctx, s, 28, 0.4);
  },
  concrete(ctx, s) {
    ctx.fillStyle = '#7b7a74'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 31, 0.5, 6);
    speckle(ctx, s, 32, 1500, '#333', 1.4);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, s / 2 - 1, s, 2);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    for (const [x, y] of [[s * 0.25, s * 0.25], [s * 0.75, s * 0.25], [s * 0.25, s * 0.75], [s * 0.75, s * 0.75]]) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
    stains(ctx, s, 33, 14, 'rgba(40,35,25,1)');
  },
  concrete_floor(ctx, s) {
    ctx.fillStyle = '#5f5d58'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 34, 0.5, 6);
    speckle(ctx, s, 35, 2500, '#222', 1.2);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, s, s);
  },
  brick(ctx, s) {
    ctx.fillStyle = '#3a302a'; ctx.fillRect(0, 0, s, s);
    const r = mulberry32(41), rows = 12, bw = s / 4;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 5; x++) {
      const off = y % 2 ? bw / 2 : 0;
      const c = 85 + r() * 40;
      ctx.fillStyle = `rgb(${c},${c * 0.45},${c * 0.35})`;
      ctx.fillRect(x * bw + off + 2, (y * s) / rows + 2, bw - 4, s / rows - 4);
    }
    grime(ctx, s, 42, 0.45);
    stains(ctx, s, 43, 10, 'rgba(10,10,10,1)');
  },
  metal_panel(ctx, s) {
    ctx.fillStyle = '#596063'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 51, 0.35, 5);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, s, 3); ctx.fillRect(0, 0, 3, s); ctx.fillRect(s / 2, 0, 2, s);
    ctx.fillStyle = 'rgba(255,255,255,.15)';
    for (let i = 0; i < 4; i++) for (const x of [10, s / 2 - 10, s / 2 + 12, s - 10]) { ctx.beginPath(); ctx.arc(x, 10 + (i * s) / 4, 2.5, 0, 7); ctx.fill(); }
    stains(ctx, s, 52, 16, 'rgba(110,50,15,1)');
  },
  rust(ctx, s) {
    ctx.fillStyle = '#5a3a26'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 53, 0.6, 6);
    speckle(ctx, s, 54, 3000, '#2a1408', 1.5);
    speckle(ctx, s, 55, 1500, '#a3602a', 1.3);
  },
  tile_lab(ctx, s) {
    ctx.fillStyle = '#9fa7a2'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#4b524e';
    for (let i = 0; i <= 4; i++) { ctx.fillRect(0, (i * s) / 4 - 1, s, 2); ctx.fillRect((i * s) / 4 - 1, 0, 2, s); }
    stains(ctx, s, 56, 10, 'rgba(60,70,40,1)');
    grime(ctx, s, 57, 0.4);
  },
  grate(ctx, s) {
    ctx.fillStyle = '#1e1f1e'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#595c58'; ctx.lineWidth = 5;
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo((i * s) / 8, 0); ctx.lineTo((i * s) / 8, s); ctx.stroke(); }
    ctx.lineWidth = 3;
    for (let i = 0; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(0, (i * s) / 16); ctx.lineTo(s, (i * s) / 16); ctx.stroke(); }
    grime(ctx, s, 58, 0.4);
  },
  gravel(ctx, s) {
    ctx.fillStyle = '#4b4842'; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 61, 6000, '#1c1b19', 2.2);
    speckle(ctx, s, 62, 4000, '#8a857a', 1.8);
    grime(ctx, s, 63, 0.4);
  },
  mud(ctx, s) {
    ctx.fillStyle = '#3a2e22'; ctx.fillRect(0, 0, s, s);
    grime(ctx, s, 64, 0.6, 6);
    speckle(ctx, s, 65, 1200, '#151008', 3);
    ctx.fillStyle = 'rgba(120,130,140,.12)';
    const r = mulberry32(66);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(r() * s, r() * s, 10 + r() * 30, 5 + r() * 10, r() * 3, 0, 7); ctx.fill(); }
  },
  vines(ctx, s) {
    PAINTERS.concrete(ctx, s);
    const r = mulberry32(67);
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(${30 + r() * 30},${28 + r() * 25},${15 + r() * 10},${0.6 + r() * 0.4})`;
      ctx.lineWidth = 1 + r() * 3;
      let x = r() * s, y = 0;
      ctx.beginPath(); ctx.moveTo(x, y);
      while (y < s) { x += (r() - 0.5) * 30; y += 10 + r() * 20; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  },
  asphalt(ctx, s) {
    ctx.fillStyle = '#2c2c2b'; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 71, 7000, '#555', 1.2);
    grime(ctx, s, 72, 0.4);
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5;
    const r = mulberry32(73);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); let x = r() * s, y = r() * s; ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; ctx.lineTo(x, y); } ctx.stroke(); }
  },
  wood_dark(ctx, s) {
    ctx.fillStyle = '#3b2618'; ctx.fillRect(0, 0, s, s);
    const r = mulberry32(81);
    for (let k = 0; k < 120; k++) {
      ctx.strokeStyle = `rgba(15,8,3,${0.1 + r() * 0.2})`;
      ctx.beginPath(); const x = r() * s; ctx.moveTo(x, 0); ctx.bezierCurveTo(x + r() * 8 - 4, s / 3, x + r() * 8 - 4, (2 * s) / 3, x, s); ctx.stroke();
    }
    grime(ctx, s, 82, 0.25);
  },
  fabric(ctx, s) {
    ctx.fillStyle = '#6b6152'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 3) { ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(i, 0, 1, s); ctx.fillRect(0, i, s, 1); }
    grime(ctx, s, 83, 0.3);
  },
  hedge_dead(ctx, s) {
    ctx.fillStyle = '#2b2419'; ctx.fillRect(0, 0, s, s);
    const r = mulberry32(84);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = `rgba(${60 + r() * 50},${50 + r() * 30},${25 + r() * 20},.7)`;
      ctx.lineWidth = 1 + r() * 1.5;
      const x = r() * s, y = r() * s, a = r() * Math.PI * 2, l = 4 + r() * 14;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  },
};

export function getTexture(key, repeat = 1) {
  const ck = key + ':' + repeat;
  if (cache.has(ck)) return cache.get(ck);
  let base = cache.get(key + ':base');
  if (!base) {
    const size = 256;
    const [c, ctx] = canvas(size);
    (PAINTERS[key] || PAINTERS.concrete)(ctx, size);
    base = c;
    cache.set(key + ':base', base);
  }
  const tex = new THREE.CanvasTexture(base);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData.shared = true;
  cache.set(ck, tex);
  return tex;
}

const matCache = new Map();
// Shared PBR-ish material for a painted surface.
export function surfaceMaterial(key, opts = {}) {
  const ck = key + JSON.stringify(opts);
  if (matCache.has(ck)) return matCache.get(ck);
  const map = getTexture(key, opts.repeat || 1);
  const m = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: opts.bump ?? 0.6,
    roughness: opts.roughness ?? 0.9,
    metalness: opts.metalness ?? 0,
    color: opts.color ?? 0xffffff,
  });
  m.userData.shared = true;
  matCache.set(ck, m);
  return m;
}

// Text written onto a canvas texture (signs, labels, murals).
export function textTexture(lines, { w = 512, h = 256, bg = '#1b1a18', fg = '#d9d3c4', font = 'bold 64px Georgia', align = 'center', grimy = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = fg; ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const arr = Array.isArray(lines) ? lines : [lines];
  const lh = h / (arr.length + 1);
  arr.forEach((l, i) => ctx.fillText(l, align === 'center' ? w / 2 : 20, lh * (i + 1)));
  if (grimy && bg) {
    const r = mulberry32(w + h);
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.3})`; ctx.fillRect(r() * w, r() * h, r() * 4, r() * 4); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function canvasTexture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
