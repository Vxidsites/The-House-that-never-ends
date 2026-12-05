import * as THREE from 'three';
import { EffectComposer } from '../../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from '../../vendor/three/addons/postprocessing/ShaderPass.js';

// Owns the WebGL renderer, the main scene/camera, quality settings and the post stack
// (bloom -> tone map -> camera grade: colour grade, lens vignette, chromatic fringe, grain).
const QUALITY = {
  low:    { pixelRatio: 0.75, shadows: false, shadowSize: 512,  maxPR: 1,    post: false },
  medium: { pixelRatio: 1,    shadows: true,  shadowSize: 1024, maxPR: 1.25, post: true },
  high:   { pixelRatio: 1,    shadows: true,  shadowSize: 2048, maxPR: 2,    post: true },
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    vignette: { value: 0.9 },
    aberration: { value: 0.0005 },
    grain: { value: 0.055 },
    saturation: { value: 0.82 },
    hurt: { value: 0 },
    shadowTint: { value: new THREE.Color(0.86, 0.95, 1.05) },
    highTint: { value: new THREE.Color(1.06, 1.0, 0.9) },
    fade: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, vignette, aberration, grain, saturation, hurt, fade;
    uniform vec3 shadowTint, highTint; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*37.0) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5;
      float r2 = dot(c, c);
      vec2 off = c * r2 * (aberration * 40.0 + hurt * 0.08);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, saturation);
      col *= mix(shadowTint, highTint, smoothstep(0.05, 0.6, l));
      col = mix(col, vec3(l * 1.2, l * 0.15, l * 0.1) + vec3(0.25, 0.0, 0.0) * hurt, clamp(hurt, 0.0, 1.0) * 0.75);
      float v = smoothstep(0.95, 0.18, sqrt(r2) * vignette * 1.25);
      col *= mix(0.25, 1.0, v);
      col += (hash(vUv * 900.0) - 0.5) * grain;
      col *= 1.0 - fade;
      gl_FragColor = vec4(col, 1.0);
    }`,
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

    // post stack
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.4, 0.6, 0.9);
    this.output = new OutputPass();
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);
    this.composer.addPass(this.grade);
    this.fx = this.grade.uniforms;
    this.fxHurt = 0;
    this.t0 = performance.now();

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
    this.composer.setPixelRatio(pr);
    this.composer.setSize(innerWidth, innerHeight);
    this.bloom.setSize(innerWidth * pr / 2, innerHeight * pr / 2);
    for (const cam of [this.camera, this.activeCamera]) {
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
    }
  }

  // red-out / aberration kick used by the knife scene and injuries
  hurt(amount) { this.fxHurt = Math.max(this.fxHurt, amount); }

  render() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - (this._last || now)) / 1000);
    this._last = now;
    this.fxHurt = Math.max(0, this.fxHurt - dt * 0.6);
    if (this.quality.post) {
      this.renderPass.camera = this.activeCamera;
      this.fx.time.value = (now - this.t0) / 1000 % 100;
      this.fx.hurt.value = this.fxHurt;
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.activeCamera);
    }
  }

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
