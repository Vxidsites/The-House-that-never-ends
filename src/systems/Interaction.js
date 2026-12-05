import * as THREE from 'three';

// Ray-vs-box picking of interactable entities in front of the camera.
export class Interaction {
  constructor(game) {
    this.game = game;
    this.ray = new THREE.Ray();
    this.tmp = new THREE.Vector3();
    this.current = null;
  }

  update() {
    const g = this.game;
    const p = g.player;
    if (p.hidden) {
      g.ui.setPrompt('Leave hiding spot');
      if (g.input.hit('KeyE')) p.exitHide();
      return;
    }
    const cam = g.engine.camera;
    cam.getWorldPosition(this.ray.origin);
    cam.getWorldDirection(this.ray.direction);
    let best = null, bestD = Infinity;
    for (const e of g.level.entities) {
      if (!e.interact || !e.hit) continue;
      const range = e.interact.range || 2.3;
      const c = e.hit.getCenter(this.tmp);
      if (c.distanceTo(this.ray.origin) > range + 1.5) continue;
      const hit = this.ray.intersectBox(e.hit, this.tmp);
      if (!hit) continue;
      const d = hit.distanceTo(this.ray.origin);
      if (d < range && d < bestD) { best = e; bestD = d; this.hitPt = (this.hitPt || new THREE.Vector3()).copy(hit).addScaledVector(this.ray.direction, -0.12); }
    }
    // Something solid in the way? Check wall LOS from camera to hit point.
    if (best) {
      const L = g.level;
      const c = this.hitPt;
      const [ax, az] = L.toCell(this.ray.origin.x, this.ray.origin.z), [bx, bz] = L.toCell(c.x, c.z);
      if ((Math.abs(ax - bx) + Math.abs(az - bz)) > 1 && !L.los(this.ray.origin.x, this.ray.origin.z, c.x, c.z)) best = null;
    }
    let prompt = best ? best.interact.prompt(g) : null;
    if (!prompt) best = null;
    this.current = best;
    g.ui.setPrompt(prompt);
    if (best && g.input.hit('KeyE')) best.interact.use(g);
  }
}
