// The lie of the land: a height field, and the road through it.
import * as THREE from 'three';
import { PLACES } from './places';

/** One step of height. */
export const T = 0.17;
export const LOWEST = -3;

const NX = 210;
const NZ = 168;
export const W = 23;
export const D = 18.4;

const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// Value noise, seeded, so the coastline is the same for everyone.
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const a = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u;
  const b = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u;
  return (a * (1 - v) + b * v) * 2 - 1;
}

// ---------- the road ----------
const LEAD_IN: [number, number, number][] = [[-3.6, 12.5, -3.4]];
export const ROAD = new THREE.CatmullRomCurve3(
  [
    ...LEAD_IN.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    ...PLACES.map((p) => new THREE.Vector3(p.stop[0], p.level + 0.5 + (p.id === 'fiu' ? 1 : 0), p.stop[1])),
  ],
  false,
  'centripetal',
);
ROAD.arcLengthDivisions = 600;
const ROAD_PTS = ROAD.getSpacedPoints(500);

/** How far along the road (0..1) each stop is. */
export const STOP_T = Object.fromEntries(
  PLACES.map((p) => {
    let best = 0;
    let dist = Infinity;
    ROAD_PTS.forEach((q, i) => {
      const d = Math.hypot(q.x - p.stop[0], q.z - p.stop[1]);
      if (d < dist) [best, dist] = [i, d];
    });
    return [p.id, best / 500];
  }),
) as Record<string, number>;

function nearestRoad(x: number, z: number) {
  let d2 = Infinity;
  let y = 0;
  for (const q of ROAD_PTS) {
    const d = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (d < d2) [d2, y] = [d, q.y];
  }
  return { d: Math.sqrt(d2), y };
}

// ---------- height ----------
/** Extra shape: the summit behind Labrynth, a few hills, and bays that keep the coast from being an oval. */
const SHAPE: [x: number, z: number, level: number, weight: number][] = [
  [0.1, -6.1, 18.5, 1.5],
  [-3.9, -5.4, 9, 0.8],
  [4.4, -5.6, 9, 0.7],
  [0.9, 1.4, 4, 0.5],
  [-2.6, 1.7, 4, 0.5],
  [6.4, 0.8, 3, 0.7],
  [2.4, 5.1, 1, 0.6],
  [2.9, 6.6, -3.5, 1.6],
  [8.9, 1.4, -2.5, 1.1],
  [-8.6, -2.2, -2, 1],
  [-2.6, 6.1, -2.5, 1.2],
  [-7.6, 3.4, -1.5, 0.9],
  [-6.6, 6.2, -2.5, 1],
];
const COAST = Array.from({ length: 28 }, (_, i): [number, number, number, number] => {
  const a = (i / 28) * Math.PI * 2;
  const k = 1 + 0.06 * Math.sin(a * 3 + 1);
  return [Math.cos(a) * 10.4 * k, Math.sin(a) * 8.1 * k, -6, 1.4];
});
const CONTROL = [...PLACES.map((p) => [p.at[0], p.at[1], p.level + 0.5, 1.3] as const), ...SHAPE, ...COAST];

export const LAKE = { x: -7.15, z: 0.75, r: 1.0 };

function height(x: number, z: number) {
  let sum = 0;
  let w = 0;
  for (const [cx, cz, level, weight] of CONTROL) {
    const k = weight / ((cx - x) ** 2 + (cz - z) ** 2 + 0.25) ** 1.5;
    sum += level * k;
    w += k;
  }
  let h = sum / w + noise(x * 0.75, z * 0.75) * 0.9 + noise(x * 1.9 + 7, z * 1.9) * 0.45;
  for (const p of PLACES) {
    const d = Math.hypot(x - p.at[0], z - p.at[1]);
    h += (p.level + 0.5 - h) * (1 - smooth(p.r, p.r + 0.7, d));
  }
  const road = nearestRoad(x, z);
  h += (road.y - h) * (1 - smooth(0.34, 0.95, road.d));
  const lake = Math.hypot((x - LAKE.x) * 0.85, z - LAKE.z) + noise(x * 1.3, z * 1.3) * 0.15;
  h += (Math.min(h, 1.5) - h) * (1 - smooth(LAKE.r - 0.1, LAKE.r + 0.35, lake));
  return h;
}

const field = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) {
  for (let i = 0; i < NX; i++) {
    field[j * NX + i] = height(((i + 0.5) / NX - 0.5) * W, ((j + 0.5) / NZ - 0.5) * D);
  }
}

/** Height of the ground, in steps of T. */
export function heightAt(x: number, z: number) {
  const fx = (x / W + 0.5) * NX - 0.5;
  const fz = (z / D + 0.5) * NZ - 0.5;
  const i = Math.min(NX - 2, Math.max(0, Math.floor(fx)));
  const j = Math.min(NZ - 2, Math.max(0, Math.floor(fz)));
  const [u, v] = [fx - i, fz - j];
  const at = (a: number, b: number) => field[b * NX + a]!;
  const h =
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  return h;
}
/** The same, rounded down. */
export const levelAt = (x: number, z: number) => Math.max(LOWEST - 1, Math.floor(heightAt(x, z)));
export const roadDistance = (x: number, z: number) => nearestRoad(x, z).d;
