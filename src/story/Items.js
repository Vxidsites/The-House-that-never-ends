// Item registry. `model` maps to ITEM_MODELS in Props.js.
export const ITEMS = {
  screwdriver: { name: 'Screwdriver', icon: '🪛', model: 'screwdriver', desc: 'Flat-head, red handle worn smooth. Opens vent grates and camera housings.' },
  flashlight: { name: 'Flashlight', icon: '🔦', model: 'flashlight', desc: 'Heavy, rubber-gripped. [F] to toggle. It eats batteries, and light can be seen.' },
  battery: { name: 'Battery', icon: '🔋', model: 'battery', desc: 'A D-cell. Recharges the flashlight.', stack: true, usable: true },
  key_basement: { name: 'Padlock key', icon: '🗝', model: 'key', color: 0x9a9a92, desc: 'Small and steel. A paper tag reads "CELLAR".' },
  key_deadbolt: { name: 'Brass key', icon: '🗝', model: 'key', color: 0xb39a5c, desc: 'Heavy. Old. Warm, as if someone held it for a long time.' },
  valve_wheel: { name: 'Valve wheel', icon: '⚙', model: 'valve', desc: 'A cast-iron wheel, painted red. It fits a square spindle.' },
  shaft_crank: { name: 'Hand crank', icon: '⟲', model: 'crank', desc: 'An L-shaped crank. Mara scratched "#12" into the handle.' },
  card_maint: { name: 'Maintenance card', icon: '▭', model: 'card', color: 0x2d6ca8, desc: 'HALDEN ANNEX — MAINTENANCE — LEVEL 1. The photo has been scratched out.' },
  card_director: { name: 'Director\'s card', icon: '▬', model: 'card', color: 0x8a2a1a, desc: 'HALDEN ANNEX — DIRECTOR — ALL AREAS. Name: E. VOSS. Expired 1994. Still works.' },
  fuse: { name: 'Fuse', icon: '◖', model: 'fuse', desc: 'A ceramic cartridge fuse, 60 amp. The service lift needs three.', stack: true },
  tape_401: { name: 'Tape: Session 401', icon: '▤', model: 'tape', desc: 'A cassette labelled in faded pencil: "SESSION 401 — SUBJECT 1 — DO NOT ARCHIVE". It belongs on air.' },
};
