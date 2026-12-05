// Keyboard + mouse input with edge detection and pointer-lock management.
export class Input {
  constructor(game) {
    this.game = game;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.locked = false;
    this.wantLock = false;
    this.canvas = document.getElementById('view');
    this.debugNoLock = new URLSearchParams(location.search).has('debug');

    addEventListener('keydown', (e) => {
      const playing = game.state === 'playing';
      // Prevent browser shortcuts from stealing game keys while playing.
      if (playing && (e.code === 'Tab' || e.code === 'Space' || e.ctrlKey || e.code.startsWith('Arrow'))) e.preventDefault();
      if (e.code === 'Tab') e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      game.onKeyDown?.(e);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    addEventListener('blur', () => this.keys.clear());

    addEventListener('mousemove', (e) => {
      if (this.locked || (this.debugNoLock && game.state === 'playing')) {
        this.mouseDX += e.movementX || 0;
        this.mouseDY += e.movementY || 0;
      }
    });
    addEventListener('mousedown', (e) => { this.pressed.add('Mouse' + e.button); this.keys.add('Mouse' + e.button); });
    addEventListener('mouseup', (e) => { this.keys.delete('Mouse' + e.button); });

    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === this.canvas;
      if (was && !this.locked) game.onPointerUnlock?.();
      if (this.locked) game.onPointerLock?.();
    });
    document.addEventListener('pointerlockerror', () => game.onPointerLockError?.());
  }

  down(code) { return this.keys.has(code); }
  hit(code) { return this.pressed.has(code); }
  anyDown(...codes) { return codes.some((c) => this.keys.has(c)); }

  lock() {
    if (this.debugNoLock) { this.locked = false; this.game.onPointerLock?.(); return; }
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => this.game.onPointerLockError?.());
    } catch (e) { this.game.onPointerLockError?.(); }
  }
  unlock() {
    if (document.pointerLockElement) {
      this.expectUnlock = true;
      document.exitPointerLock();
    }
  }
  endFrame() {
    this.pressed.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
}
