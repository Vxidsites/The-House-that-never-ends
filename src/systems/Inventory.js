import { ITEMS } from '../story/Items.js';

export class Inventory {
  constructor(game) { this.game = game; }
  get list() { return this.game.session.inventory; }

  count(id) { return this.list.find((x) => x.id === id)?.n || 0; }
  has(id) { return this.count(id) > 0; }

  add(id, n = 1, silent = false) {
    const def = ITEMS[id];
    if (!def) { console.warn('unknown item', id); return; }
    const ex = this.list.find((x) => x.id === id);
    if (ex) ex.n += n; else this.list.push({ id, n });
    if (!silent) this.game.ui.toast(def.name + (n > 1 ? ` ×${n}` : ''));
    if (id === 'flashlight') this.game.ui.hint('<kbd>F</kbd> flashlight. It uses batteries, and he can see the beam.', 9);
    if (id === 'battery' && !this.game.flag('hint_battery')) { this.game.setFlag('hint_battery'); this.game.ui.hint('Use batteries from the inventory, <kbd>Tab</kbd>.', 6); }
    this.game.bus.emit('item', id);
  }

  remove(id, n = 1) {
    const ex = this.list.find((x) => x.id === id);
    if (!ex) return;
    ex.n -= n;
    if (ex.n <= 0) this.list.splice(this.list.indexOf(ex), 1);
  }

  use(id) {
    const g = this.game;
    if (id === 'battery') {
      if (!this.has('flashlight')) { g.ui.thought('Nothing to put it in yet.'); return false; }
      if (g.session.battery > 95) { g.ui.thought('The flashlight is already full.'); return false; }
      this.remove('battery');
      g.session.battery = Math.min(100, g.session.battery + 60);
      g.audio.play('unlock', { vol: 0.5 });
      g.ui.toast('Batteries in');
      return true;
    }
    if (id === 'flashlight') { g.player.toggleFlashlight(); return true; }
    if (id === 'tape_401') { g.ui.thought('If I could get this on the air, people would hear it.'); return false; }
    return false;
  }
}
