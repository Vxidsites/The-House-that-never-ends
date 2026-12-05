// Build an ASCII map from rectangles: start solid, carve rooms/corridors, then stamp markers.
export function carveMap(w, h, { rooms = [], marks = [] }) {
  const g = Array.from({ length: h }, () => Array(w).fill('#'));
  for (const [x0, z0, x1, z1, ch = '.'] of rooms) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = ch;
  for (const [x, z, ch] of marks) g[z][x] = ch;
  return g.map((r) => r.join(''));
}
