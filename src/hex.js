// Hexagon-Mathematik (axiale Koordinaten, "pointy-top")
export const SIZE = 1; // Umkreisradius eines Hex-Feldes
export const SQRT3 = Math.sqrt(3);

// Die 6 Nachbarrichtungen in axialen Koordinaten
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];

export const key = (q, r) => q + ',' + r;
export const parseKey = (k) => k.split(',').map(Number);

export function hexToWorld(q, r) {
  return { x: SIZE * SQRT3 * (q + r / 2), z: SIZE * 1.5 * r };
}

export function worldToHex(x, z) {
  const q = ((SQRT3 / 3) * x - z / 3) / SIZE;
  const r = ((2 / 3) * z) / SIZE;
  return hexRound(q, r);
}

function hexRound(q, r) {
  const s = -q - r;
  let rq = Math.round(q), rr = Math.round(r);
  const rs = Math.round(s);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
  if (dq > dr && dq > ds) rq = -rr - rs;
  else if (dr > ds) rr = -rq - rs;
  return [rq + 0, rr + 0];
}

// Dreht eine axiale Koordinate um times * 60° um den Ursprung
export function rotate(q, r, times) {
  const n = ((times % 6) + 6) % 6;
  for (let i = 0; i < n; i++) {
    const nq = -r, nr = q + r;
    q = nq; r = nr;
  }
  return [q + 0, r + 0];
}

export const neighbors = (q, r) => DIRS.map(([dq, dr]) => [q + dq, r + dr]);

// Ecken eines Hex-Feldes (2D, x/y) für Canvas-Zeichnungen
export function hexCorners2D(cx, cy, s) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push([cx + s * Math.cos(a), cy + s * Math.sin(a)]);
  }
  return pts;
}

// Winkel (Welt x/z) von der Feldmitte zur Kante i
export function edgeAngle(i) {
  const [dq, dr] = DIRS[i];
  return Math.atan2(1.5 * dr, SQRT3 * (dq + dr / 2));
}

// Index der Richtung (dq, dr) in DIRS
export function dirIndex(dq, dr) {
  return DIRS.findIndex(([a, b]) => a === dq && b === dr);
}

// Seiten eines Feldes mitdrehen, wenn das Teil um rot * 60° gedreht wird
export function rotateSides(sides, rot) {
  const out = new Array(6);
  for (let i = 0; i < 6; i++) {
    const [a, b] = rotate(DIRS[i][0], DIRS[i][1], rot);
    out[dirIndex(a, b)] = sides[i];
  }
  return out;
}
