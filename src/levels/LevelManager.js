import { Level } from '../world/Level.js';
import makeHouse from './house.js';
import makeCourtyard from './courtyard.js';
import makeMaze from './maze.js';
import makeFacility from './facility.js';
import makeCore from './core.js';
import { CHAPTERS } from '../ui/UI.js';

const REGISTRY = { house: makeHouse, courtyard: makeCourtyard, maze: makeMaze, facility: makeFacility, core: makeCore };

const FACE = { N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 };
export const faceYaw = (f) => (typeof f === 'number' ? f : FACE[f] ?? 0);

export class LevelManager {
  constructor(game) { this.game = game; }

  unload() {
    const g = this.game;
    if (!g.level) return;
    g.ai.despawn();
    g.surveillance.reset();
    g.level.dispose();
    g.level = null;
  }

  // spawn: name of def.spawns entry, or {x,z,yaw} from a checkpoint
  async load(id, spawn = 'start', isNewArrival = false) {
    const g = this.game;
    g.ui.loading('…');
    g.voice.stop();
    g.ui.closePanels(true);
    g.ui.showHUD(false);
    await new Promise((r) => setTimeout(r, 30));
    this.unload();
    g.menuScene.stop();
    const def = REGISTRY[id]();
    g.session.levelId = id;
    g.session.chapter = def.chapter;
    const level = new Level(g, def);
    g.level = level;
    level.build();
    g.engine.scene.add(level.root);
    g.ai.attach(level);
    g.director.onLevel(level);
    let sp;
    if (typeof spawn === 'string') {
      const s = def.spawns[spawn] || def.spawns.start;
      const c = s.pos ? { x: s.pos[0], z: s.pos[1] } : level.center(s.at[0], s.at[1]);
      sp = { x: c.x + (s.off?.[0] || 0), z: c.z + (s.off?.[1] || 0), yaw: faceYaw(s.face) };
    } else sp = spawn;
    g.player.locked = false;
    g.player.lookTarget = null;
    g.player.spawn(sp.x, sp.z, sp.yaw);
    g.player.flashOn = false; g.ui.setFlash(false);
    g.audio.setAmbience(def.ambience);
    g.audio.setChase(false);
    g.audio.alarm(false);
    g.engine.activeCamera = g.engine.camera;
    // compile shaders before revealing (avoids a hitch on first frame)
    try { g.engine.renderer.compile(g.engine.scene, g.engine.camera); } catch (e) { /* ignore */ }
    g.ui.screen(null);
    g.ui.fade(true, 1);
    g.setMode('playing');
    g.ui.setObjective(g.session.objective);
    def.script?.onLoad?.(level, g, { fresh: isNewArrival });
    if (isNewArrival) {
      g.ui.chapterCard(def.chapter, CHAPTERS[def.chapter - 1].title);
      g.checkpoint('arrive_' + id, sp, true);
    }
    await new Promise((r) => setTimeout(r, 60));
    g.ui.fade(false, 1400);
  }

  async goto(id, spawn = 'start') {
    const g = this.game;
    g.mode = 'cinematic';
    await g.ui.fade(true, 900);
    await this.load(id, spawn, true);
  }
}
