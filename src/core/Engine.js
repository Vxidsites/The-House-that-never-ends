import * as THREE from 'three';

// Owns the WebGL renderer, the main scene/camera and quality settings.
const QUALITY = {
  low:    { pixelRatio: 0.75, shadows: false, shadowSize: 512,  maxPR: 1 },
  medium: { pixelRatio: 1,    shadows: true,  shadowSize: 1024, maxPR: 1.25 },
  high:   { pixelRatio: 1,    shadows: true,  shadowSize: 2048, maxPR: 2 },
};

export class Engine {
  constructor(game) {
    this.game = game;
    const s = game.settings.data;
    this.canvas = document.getElementById('view');
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: s.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.camera = new THREE.PerspectiveCamera(s.fov, innerWidth / innerHeight, 0.04, 420);
    this.camera.layers.enable(0);
    this.scene.add(this.camera);
    this.activeCamera = this.camera;

    addEventListener('resize', () => this.resize());
    game.settings.onChange(() => this.applySettings());
    this.applySettings();
  }

  get quality() { return QUALITY[this.game.settings.data.quality] || QUALITY.medium; }

  applySettings() {
    const s = this.game.settings.data;
    const q = this.quality;
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.toneMappingExposure = 1.05 * s.brightness;
    this.camera.fov = s.fov;
    this.resize();
    this.game.bus?.emit('quality', q);
  }

  resize() {
    const s = this.game.settings.data;
    const q = this.quality;
    const pr = Math.min(devicePixelRatio || 1, q.maxPR) * q.pixelRatio * s.resScale;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(innerWidth, innerHeight, false);
    for (const cam of [this.camera, this.activeCamera]) {
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
    }
  }

  render() {
    this.renderer.render(this.scene, this.activeCamera);
  }

  // Dispose every geometry/material/texture under an object.
  static dispose(root) {
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const k of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap', 'normalMap']) {
            if (m[k] && !m[k].userData.shared) m[k].dispose();
          }
          if (!m.userData.shared) m.dispose();
        }
      }
    });
  }
}
