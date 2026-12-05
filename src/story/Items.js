// Item registry. `model` maps to ITEM_MODELS in Props.js.
export const ITEMS = {
  screwdriver: { name: 'Screwdriver', icon: '🪛', model: 'screwdriver', desc: 'Red handle. Good for vent covers and camera casings.' },
  flashlight: { name: 'Flashlight', icon: '🔦', model: 'flashlight', desc: 'Press F. Uses batteries.' },
  battery: { name: 'Battery', icon: '🔋', model: 'battery', desc: 'For the flashlight.', stack: true, usable: true },
  key_basement: { name: 'Padlock key', icon: '🗝', model: 'key', color: 0x9a9a92, desc: 'Small key. The tag says CELLAR.' },
  key_deadbolt: { name: 'Brass key', icon: '🗝', model: 'key', color: 0xb39a5c, desc: 'Heavy old key for the front door deadbolt.' },
  valve_wheel: { name: 'Valve wheel', icon: '⚙', model: 'valve', desc: 'Iron wheel, painted red. Fits a square shaft.' },
  shaft_crank: { name: 'Hand crank', icon: '⟲', model: 'crank', desc: 'A hand crank. Mara scratched 12 into the handle.' },
  card_maint: { name: 'Maintenance card', icon: '▭', model: 'card', color: 0x2d6ca8, desc: 'Halden Annex maintenance pass. Someone scratched the photo off.' },
  card_director: { name: 'Director\'s card', icon: '▬', model: 'card', color: 0x8a2a1a, desc: 'All-areas pass. E. Voss, Director. Expired 1994.' },
  fuse: { name: 'Fuse', icon: '◖', model: 'fuse', desc: '60 amp. The lift needs three.', stack: true },
  tape_401: { name: 'Tape: Session 401', icon: '▤', model: 'tape', desc: 'Pencil on the label: SESSION 401, DO NOT PLAY.' },
};
