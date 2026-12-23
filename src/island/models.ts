// The places on the island. Everything that does not move is merged into one mesh per place (kit.ts).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crown, mangrove, plant, rng, tint } from './foliage';
import { BRICK, CONCRETE, GLASS, Kit, LIGHT, METAL, PAINT, RIBBED, TILES, WOOD, type At } from './kit';
import type { PlaceId } from './places';

const INK = '#26323a';
const BLACK = '#1b2126';
const WHITE = '#f6f1e6';
const STONE = '#d9d3c6';
const RED = '#cc3a24';
const ORANGE = '#ee7f2d';
const YELLOW = '#f7b51c';
const BLUE = '#2f6fb0';
const NAVY = '#22406b';
const PLANK = '#b08457';
const DARKWOOD = '#7c5636';
const STEEL = '#a7b1b5';
const PIPE = '#8b979c';
const TAR = '#54585a';
const LEAF = '#4e8a4a';
const HALF = Math.PI / 2;

export interface Model {
  group: THREE.Group;
  /** Moves the parts that move; `t` in seconds. */
  tick?: (t: number) => void;
  /** The moving part its papers come out of. */
  mouth?: THREE.Object3D;
}
const model = (...children: THREE.Object3D[]) => {
  const group = new THREE.Group();
  group.add(...children);
  return group;
};
/** Bushes and small trees around a place. */
const bushes = (list: [x: number, z: number, r: number, y?: number][], colour = LEAF, seed = 5) =>
  plant(
    tint(
      mergeGeometries(
        list.map(([x, z, r, y = 0], i) =>
          crown(
            [
              [x, y + r * 0.62, z, r, 0.85],
              [x + r * 0.72, y + r * 0.45, z + r * 0.2, r * 0.66, 0.85],
              [x - r * 0.55, y + r * 0.42, z + r * 0.45, r * 0.6, 0.85],
            ],
            seed + i,
          ),
        ),
      ),
      colour,
    ),
  );

// ---------- Labrynth: the nuclear plant ----------
const TOWERS = [
  [-0.55, -0.35, 1.05],
  [0.32, -0.62, 1.05],
] as const;
function nuclear(): Model {
  const k = new Kit();
  // the yard
  k.of(CONCRETE).box(1.9, 0.02, 0.62, '#aaa69c', [0.12, -0.004, 0.42]);
  for (const [x, z, s] of TOWERS) {
    const r = (y: number) => 0.3 * Math.sqrt(1 + ((y - 0.92) / 0.6) ** 2);
    const [low, top] = [0.1, 1.24];
    const out = Array.from({ length: 19 }, (_, i): [number, number] => {
      const y = low + ((top - low) * i) / 18;
      return [r(y) * s, y * s];
    });
    const inside = [1, 0.8, 0.5, 0.2].map((u): [number, number] => {
      const y = low + (top - low) * u;
      return [(r(y) - 0.022) * s, y * s];
    });
    k.of(CONCRETE).lathe([...out, ...inside], '#ece7da', [x, 0, z], 48);
    // standing on slanted legs, dark air behind them
    k.of(PAINT).lathe(
      [
        [r(0) * s * 0.93, 0],
        [r(low) * s * 0.95, low * s],
      ],
      '#4c5254',
      [x, 0, z],
    );
    for (let i = 0; i < 26; i++) {
      const [a, b] = [(i / 26) * Math.PI * 2, ((i + (i % 2 ? 0.85 : -0.85)) / 26) * Math.PI * 2];
      const [p, q] = [r(0) * s + 0.012, r(low) * s];
      k.bar(
        [x + Math.cos(a) * p, 0, z + Math.sin(a) * p],
        [x + Math.cos(b) * q, low * s + 0.01, z + Math.sin(b) * q],
        0.009,
        STONE,
      );
    }
    k.ring(r(low) * s, 0.014, STONE, [x, low * s, z]);
    // painted rim: red, white, red
    for (const [i, c] of [RED, '#fff', RED].entries()) {
      const [y0, y1] = [1.09 + i * 0.05, 1.14 + i * 0.05];
      k.of(PAINT).lathe(
        [
          [r(y0) * s + 0.004, y0 * s],
          [r(y1) * s + 0.004, y1 * s],
        ],
        c,
        [x, 0, z],
        48,
      );
    }
    k.ring(r(top) * s - 0.008, 0.014, '#fff', [x, top * s, z]);
    // ladder up the front
    for (const o of [-0.014, 0.014]) {
      const pts = Array.from({ length: 9 }, (_, i): At => {
        const y = 0.12 + (i / 8) * 1.1;
        return [x + 0.12 + o, y * s, z + Math.sqrt((r(y) * s) ** 2 - 0.0144) + 0.012];
      });
      k.of(METAL).rod(pts, 0.0035, PIPE, 16, 4);
    }
    for (let i = 0; i < 34; i++) {
      const y = 0.13 + (i / 34) * 1.08;
      const zz = z + Math.sqrt((r(y) * s) ** 2 - 0.0144) + 0.012;
      k.bar([x + 0.104, y * s, zz], [x + 0.136, y * s, zz], 0.0026, PIPE, 3);
    }
  }
  // reactor: ribbed drum, dome, gallery
  const R: At = [0.72, 0, 0.12];
  k.of(CONCRETE).tube(0.27, 0.275, 0.33, STONE, R, 36);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    k.box(0.022, 0.33, 0.026, WHITE, [R[0] + Math.cos(a) * 0.274, 0, R[2] + Math.sin(a) * 0.274], -a);
  }
  k.dome(0.27, WHITE, [R[0], 0.345, R[2]]).ring(0.274, 0.016, RED, [R[0], 0.345, R[2]]);
  k.tube(0.035, 0.045, 0.05, STEEL, [R[0], 0.605, R[2]], 12);
  for (let i = 0; i < 4; i++) {
    const a = 0.6 + (i / 4) * Math.PI * 2;
    const pts = [0, 0.4, 0.8, 1.2, 1.5].map((u): At => [
      R[0] + Math.cos(a) * Math.cos(u) * 0.273,
      0.345 + Math.sin(u) * 0.273,
      R[2] + Math.sin(a) * Math.cos(u) * 0.273,
    ]);
    k.rod(pts, 0.005, STONE, 10, 4);
  }
  // turbine hall
  k.of(RIBBED).box(0.92, 0.25, 0.4, '#3f7fbd', [-0.16, 0.012, 0.42]);
  k.of(METAL).cut(
    [
      [-0.225, 0],
      [0.225, 0],
      [0.225, 0.02],
      [0, 0.075],
      [-0.225, 0.02],
    ],
    0.96,
    '#dfe5e6',
    [-0.16, 0.262, 0.42],
    [0, HALF, 0],
  );
  for (let i = 0; i < 6; i++) k.pane(0.085, 0.06, [-0.52 + i * 0.125, 0.185, 0.62]);
  k.of(PAINT).box(0.15, 0.16, 0.012, WHITE, [0.2, 0.012, 0.622]);
  k.of(RIBBED).box(0.13, 0.145, 0.016, '#c7cdce', [0.2, 0.012, 0.622]);
  for (const x of [-0.46, -0.16, 0.14])
    k.of(METAL)
      .tube(0.022, 0.022, 0.05, STEEL, [x, 0.32, 0.42], 12)
      .cone(0.032, 0.022, STEEL, [x, 0.37, 0.42], 12);
  // steam pipes from the reactor to the hall
  for (const o of [0, 0.045])
    k.of(METAL).rod(
      [
        [0.52, 0.2 + o, 0.22],
        [0.42, 0.24 + o, 0.3],
        [0.34, 0.24 + o, 0.33],
        [0.28, 0.2 + o, 0.36],
      ],
      0.016,
      o ? RED : STEEL,
      14,
      8,
    );
  // stack, with its bands and platform
  for (let i = 0; i < 6; i++) {
    const at = (y: number) => 0.05 - y * 0.02;
    k.of(PAINT).tube(
      at((i + 1) * 0.16),
      at(i * 0.16),
      0.16,
      i % 2 ? RED : WHITE,
      [1.02, i * 0.16, -0.24],
      16,
    );
  }
  k.of(METAL).ring(0.056, 0.006, PIPE, [1.02, 0.66, -0.24]).ring(0.056, 0.004, PIPE, [1.02, 0.7, -0.24]);
  // two storage tanks, transformers, cars, lamp posts
  for (const x of [-0.92, -0.74]) {
    k.of(METAL)
      .tube(0.075, 0.075, 0.13, '#e9ecec', [x, 0.01, 0.3], 20)
      .dome(0.075, '#e9ecec', [x, 0.14, 0.3], 0.35);
    k.ring(0.077, 0.004, PIPE, [x, 0.08, 0.3]);
  }
  for (const x of [0.94, 1.06]) {
    k.of(PAINT).box(0.075, 0.075, 0.07, '#7f8d86', [x, 0.01, 0.46]);
    for (let i = -1; i < 2; i++) k.of(METAL).tube(0.005, 0.008, 0.05, WHITE, [x + i * 0.022, 0.085, 0.46], 8);
  }
  k.of(PAINT)
    .car(RED, [0.46, 0.015, 0.62], 0.1)
    .car(WHITE, [0.58, 0.015, 0.63], 0.04)
    .car(NAVY, [0.81, 0.015, 0.6], -0.08);
  k.of(METAL).fence(
    [
      [-0.98, 0.74],
      [1.12, 0.74],
    ],
    STEEL,
    0.07,
    0.1,
  );
  // steam, in white balls
  const white = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), white);
    p.userData = { x: i % 2 ? 0.32 : -0.55, z: i % 2 ? -0.62 : -0.35, phase: i / 8 };
    return p;
  });
  return {
    group: model(
      k.mesh(),
      bushes(
        [
          [-1.05, 0.55, 0.07],
          [1.12, 0.12, 0.08],
          [-0.02, -0.05, 0.07],
        ],
        '#6b8a44',
      ),
      ...puffs,
    ),
    tick(t) {
      for (const p of puffs) {
        const u = (t * 0.09 + p.userData.phase) % 1;
        p.position.set(p.userData.x + u * u * 0.7, 1.27 + u * 1.5, p.userData.z);
        p.scale.setScalar(0.35 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.05);
        p.visible = u < 0.87;
      }
    },
  };
}

// ---------- Labrynth: the town waiting for its permits ----------
function permits(): Model {
  const k = new Kit();
  // city hall
  const H: At = [-0.62, 0, -0.58];
  for (let i = 0; i < 3; i++)
    k.of(CONCRETE).box(0.92 - i * 0.05, 0.022, 0.68 - i * 0.07, STONE, [H[0], i * 0.02, H[2] + 0.02]);
  k.of(CONCRETE).box(0.74, 0.32, 0.4, '#f1ebdd', [H[0], 0.06, H[2] - 0.05]);
  for (let i = 0; i < 6; i++) {
    const x = H[0] - 0.3 + i * 0.12;
    k.of(PAINT).tube(0.019, 0.023, 0.27, '#fffaf0', [x, 0.08, H[2] + 0.24], 14);
    k.box(0.056, 0.02, 0.056, '#fffaf0', [x, 0.06, H[2] + 0.24]).box(0.056, 0.022, 0.056, '#fffaf0', [
      x,
      0.345,
      H[2] + 0.24,
    ]);
  }
  k.of(WOOD).box(0.085, 0.17, 0.012, DARKWOOD, [H[0], 0.06, H[2] + 0.153]);
  for (const x of [-0.27, -0.15, 0.15, 0.27]) k.pane(0.055, 0.12, [H[0] + x, 0.2, H[2] + 0.15]);
  for (const z of [-0.12, 0.02])
    for (const s of [-1, 1]) k.pane(0.06, 0.12, [H[0] + s * 0.37, 0.2, H[2] - 0.05 + z], s * HALF);
  k.of(PAINT).box(0.8, 0.035, 0.58, '#fffaf0', [H[0], 0.366, H[2] + 0.02]);
  k.cut(
    [
      [-0.4, 0],
      [0.4, 0],
      [0, 0.15],
    ],
    0.56,
    '#fffaf0',
    [H[0], 0.4, H[2] + 0.02],
  );
  k.of(TILES).cut(
    [
      [-0.43, -0.005],
      [0, 0.158],
      [0.43, -0.005],
      [0.43, 0.012],
      [0, 0.178],
      [-0.43, 0.012],
    ],
    0.6,
    '#8d9a94',
    [H[0], 0.4, H[2] + 0.02],
  );
  k.of(CONCRETE).tube(0.135, 0.14, 0.05, STONE, [H[0], 0.5, H[2] - 0.02], 24);
  k.of(GLASS).tube(0.095, 0.095, 0.11, '#31505f', [H[0], 0.55, H[2] - 0.02], 20);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.of(PAINT).tube(
      0.009,
      0.009,
      0.11,
      '#fffaf0',
      [H[0] + Math.cos(a) * 0.115, 0.55, H[2] - 0.02 + Math.sin(a) * 0.115],
      8,
    );
  }
  k.tube(0.138, 0.138, 0.02, '#fffaf0', [H[0], 0.66, H[2] - 0.02], 24);
  k.of(METAL).dome(0.128, '#4fa595', [H[0], 0.68, H[2] - 0.02], 1.05);
  k.tube(0.02, 0.024, 0.05, '#fffaf0', [H[0], 0.81, H[2] - 0.02], 10).cone(
    0.026,
    0.05,
    '#4fa595',
    [H[0], 0.86, H[2] - 0.02],
    10,
  );
  k.of(PAINT)
    .bar([H[0], 0.9, H[2] - 0.02], [H[0], 1.06, H[2] - 0.02], 0.004, STEEL)
    .box(0.1, 0.055, 0.005, RED, [H[0] + 0.052, 0.995, H[2] - 0.02]);

  k.house(0.29, 0.19, 0.34, '#e8b23e', '#4d5a63', [-0.98, 0, 0.26], 0.1);
  k.house(0.27, 0.19, 0.32, '#f4efe2', '#b0432e', [-0.5, 0, 0.34], -0.08);
  k.house(0.27, 0.19, 0.32, '#7fb6c9', '#4d5a63', [-0.03, 0, 0.4], 0.05);
  k.house(0.26, 0.19, 0.3, '#f4efe2', '#b0432e', [0.12, 0, -0.72], 0.35);
  k.of(PAINT).fence(
    [
      [-1.18, 0.6],
      [-0.78, 0.62],
    ],
    '#fffaf0',
    0.05,
    0.05,
  );
  k.fence(
    [
      [-0.68, 0.64],
      [-0.32, 0.66],
    ],
    '#fffaf0',
    0.05,
    0.05,
  );
  k.car('#3f9a8a', [-0.76, 0, 0.34], 0).car(RED, [-0.25, 0, 0.46], 0.1);

  // the building going up: slabs, columns, scaffold, and the net
  const B: At = [0.74, 0, -0.04];
  const F = 0.215;
  for (let f = 0; f < 4; f++) {
    k.of(CONCRETE).box(0.6, 0.032, 0.5, f === 3 ? '#c9b48f' : '#bdb8ac', [B[0], 0.01 + f * F, B[2]]);
    for (const dx of [-0.26, 0, 0.26])
      for (const dz of [-0.21, 0.21]) {
        if (f < 3)
          k.of(CONCRETE).box(0.036, F - 0.03, 0.036, '#a9a498', [B[0] + dx, 0.04 + f * F, B[2] + dz]);
        else
          for (const e of [-0.008, 0.008])
            k.of(METAL).bar(
              [B[0] + dx + e, 0.65, B[2] + dz],
              [B[0] + dx + e, 0.79, B[2] + dz + e],
              0.003,
              '#8a4a2c',
              4,
            );
      }
  }
  // bricks going in on the ground floor
  k.of(BRICK)
    .box(0.22, 0.17, 0.02, '#b5573c', [B[0] - 0.13, 0.042, B[2] + 0.21])
    .box(0.22, 0.09, 0.02, '#b5573c', [B[0] + 0.13, 0.042, B[2] + 0.21]);
  k.of(BRICK).box(0.02, 0.17, 0.38, '#b5573c', [B[0] - 0.26, 0.042, B[2]]);
  // scaffold on the right side and the front
  const pole = (x: number, z: number) => k.of(METAL).bar([x, 0, z], [x, 0.84, z], 0.005, STEEL, 5);
  for (const z of [-0.26, 0, 0.26]) for (const x of [0.33, 0.41]) pole(B[0] + x, B[2] + z);
  for (let f = 0; f < 4; f++) {
    const y = 0.12 + f * F;
    k.of(WOOD).box(0.08, 0.01, 0.54, PLANK, [B[0] + 0.37, y, B[2]]);
    for (const x of [0.33, 0.41])
      k.of(METAL).bar([B[0] + x, y + 0.07, B[2] - 0.27], [B[0] + x, y + 0.07, B[2] + 0.27], 0.004, STEEL, 4);
    if (f < 3)
      k.bar(
        [B[0] + 0.41, y, B[2] + (f % 2 ? 0.26 : 0)],
        [B[0] + 0.41, y + F, B[2] + (f % 2 ? 0 : 0.26)],
        0.004,
        STEEL,
        4,
      );
  }
  for (const f of [1, 2]) k.of(PAINT).box(0.6, 0.085, 0.008, ORANGE, [B[0], 0.045 + f * F, B[2] + 0.247]);
  // site: sand, pallets of brick, a mixer, a hoarding
  k.of(CONCRETE).cone(0.1, 0.075, '#d5b87e', [0.36, 0, 0.34], 14);
  for (const x of [0.52, 0.64])
    k.of(WOOD)
      .box(0.09, 0.014, 0.075, PLANK, [x, 0, 0.38])
      .of(BRICK)
      .box(0.08, 0.06, 0.065, '#b5573c', [x, 0.014, 0.38]);
  k.of(PAINT).add(
    new THREE.SphereGeometry(0.042, 12, 9).scale(1, 1.2, 1),
    YELLOW,
    [0.84, 0.075, 0.37],
    [0.6, 0, 0.3],
  );
  k.bar([0.84, 0, 0.33], [0.84, 0.06, 0.36], 0.008, INK)
    .wheel(0.02, 0.012, BLACK, [0.8, 0.02, 0.37])
    .wheel(0.02, 0.012, BLACK, [0.88, 0.02, 0.37]);

  // crane: a lattice mast and jib
  const C: At = [0.72, 0, -0.62];
  const lattice = (
    to: Kit,
    len: number,
    w: number,
    bays: number,
    at: (u: number, a: number, b: number) => At,
  ) => {
    const c = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    for (const [a, b] of c) to.of(METAL).bar(at(0, a * w, b * w), at(len, a * w, b * w), 0.0065, YELLOW, 4);
    for (let i = 0; i < bays; i++)
      c.forEach(([a, b], n) => {
        const [p, q] = c[(n + 1) % 4]!;
        const [u, v] = [(i / bays) * len, ((i + 1) / bays) * len];
        to.bar(at(i % 2 ? v : u, a * w, b * w), at(i % 2 ? u : v, p * w, q * w), 0.0035, YELLOW, 4);
      });
  };
  k.of(CONCRETE).box(0.2, 0.05, 0.2, '#a9a498', C);
  lattice(k, 1.4, 0.03, 13, (u, a, b) => [C[0] + a, 0.05 + u, C[2] + b]);
  const top = new Kit();
  lattice(top, 0.98, 0.02, 12, (u, a, b) => [0.05 + u, 0.035 + a, b]);
  lattice(top, 0.24, 0.02, 3, (u, a, b) => [-0.05 - u, 0.035 + a, b]);
  top.of(CONCRETE).box(0.1, 0.12, 0.085, '#8f8a80', [-0.25, -0.06, 0]);
  top.of(PAINT).box(0.075, 0.09, 0.08, '#fff', [0.07, -0.085, 0.05]);
  top.of(GLASS).box(0.05, 0.05, 0.084, '#31505f', [0.084, -0.06, 0.052]);
  top
    .of(METAL)
    .bar([0, 0.02, -0.02], [0, 0.26, 0], 0.007, YELLOW)
    .bar([0, 0.02, 0.02], [0, 0.26, 0], 0.007, YELLOW);
  top.bar([0, 0.26, 0], [0.66, 0.06, 0], 0.004, INK, 4).bar([0, 0.26, 0], [-0.26, 0.06, 0], 0.004, INK, 4);
  top.of(PAINT).box(0.05, 0.022, 0.05, RED, [0.72, -0.01, 0]);
  for (const o of [-0.012, 0.012]) top.of(METAL).bar([0.72 + o, 0, 0], [0.72 + o, -0.36, 0], 0.0025, INK, 4);
  top.of(PAINT).box(0.035, 0.035, 0.025, RED, [0.72, -0.39, 0]);
  for (const x of [-0.1, 0.1]) top.of(METAL).bar([0.72, -0.385, 0], [0.72 + x, -0.45, 0], 0.0025, INK, 4);
  for (let i = 0; i < 3; i++)
    top.of(METAL).box(0.26, 0.012, 0.014, '#8a4a2c', [0.72, -0.464, -0.02 + i * 0.02]);
  const jib = top.mesh(true);
  jib.position.set(C[0], 1.45, C[2]);
  return {
    group: model(
      k.mesh(),
      jib,
      bushes(
        [
          [-1.12, -0.24, 0.075],
          [-0.1, -0.24, 0.085],
          [-1.18, 0.02, 0.06],
          [0.2, 0.62, 0.05],
        ],
        '#6f9145',
        21,
      ),
    ),
    tick: (t) => (jib.rotation.y = -1.1 + Math.sin(t * 0.22) * 0.9),
  };
}

// ---------- CEIA: the power sector ----------
function ceia(): Model {
  const k = new Kit();
  const pylons: At[] = [
    [-1.0, 0, 0.5],
    [-0.1, 0, 0.3],
    [0.85, 0, 0.45],
  ];
  const H = 1.12;
  const ends: At[][] = [];
  for (const [x, , z] of pylons) {
    const wide = (y: number) => (y < 0.62 ? 0.13 - (y / 0.62) * 0.09 : 0.04 - ((y - 0.62) / 0.5) * 0.022);
    const c = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const at = (n: number, y: number): At => {
      const [a, b] = c[n % 4]!;
      return [x + a * wide(y), y, z + b * wide(y)];
    };
    const ys = [0, 0.2, 0.37, 0.51, 0.62, 0.74, 0.86, 0.98, H];
    k.of(CONCRETE);
    for (let n = 0; n < 4; n++) k.box(0.04, 0.02, 0.04, '#b9b2a4', at(n, 0));
    k.of(METAL);
    for (let i = 0; i + 1 < ys.length; i++)
      for (let n = 0; n < 4; n++) {
        const [y0, y1] = [ys[i]!, ys[i + 1]!];
        k.bar(at(n, y0), at(n, y1), 0.0072, STEEL, 4);
        k.bar(at(n, y0), at(n + 1, y1), 0.0042, STEEL, 4).bar(at(n + 1, y0), at(n, y1), 0.0042, STEEL, 4);
        k.bar(at(n, y1), at(n + 1, y1), 0.0042, STEEL, 4);
      }
    const own: At[] = [];
    for (const [y, o] of [
      [0.74, 0.28],
      [0.98, 0.21],
    ] as const)
      for (const s of [-1, 1]) {
        const tip: At = [x, y, z + s * o];
        for (const e of [-1, 1]) {
          k.bar([x + e * wide(y), y, z + s * 0.03], tip, 0.0055, STEEL, 4);
          k.bar([x + e * wide(y), y + 0.07, z + s * 0.02], tip, 0.004, STEEL, 4);
        }
        // a string of insulators
        for (let i = 0; i < 4; i++)
          k.of(GLASS).tube(0.0125, 0.0125, 0.007, '#8a4b33', [x, y - 0.022 - i * 0.014, tip[2]], 10);
        k.of(METAL);
        own.push([x, y - 0.078, tip[2]]);
      }
    ends.push(own);
  }
  k.of(PAINT);
  for (let i = 0; i < 2; i++)
    ends[i]!.forEach((a, n) => {
      const b = ends[i + 1]![n]!;
      k.rod([a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.085, (a[2] + b[2]) / 2], b], 0.0042, INK, 14, 4);
    });
  // substation: gravel, control house, two transformers and their gantry
  k.of(CONCRETE).box(0.86, 0.016, 0.44, '#c3beb1', [0.42, 0, -0.32]);
  k.of(BRICK).box(0.26, 0.17, 0.24, '#c9785a', [0.66, 0.016, -0.36]);
  k.of(PAINT).box(0.3, 0.022, 0.28, WHITE, [0.66, 0.186, -0.36]);
  k.pane(0.05, 0.055, [0.61, 0.11, -0.24]).of(PAINT).box(0.05, 0.11, 0.012, BLUE, [0.71, 0.016, -0.238]);
  for (const x of [0.14, 0.37]) {
    k.of(PAINT).box(0.13, 0.11, 0.09, '#74877d', [x, 0.03, -0.3]);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        k.box(0.01, 0.085, 0.03, '#687a71', [x - 0.05 + i * 0.02, 0.04, -0.3 + s * 0.058]);
    k.of(METAL).wheel(0.018, 0.09, '#74877d', [x + 0.03, 0.17, -0.32], 'x', 12);
    for (let i = -1; i < 2; i++) {
      for (let n = 0; n < 4; n++)
        k.of(GLASS).tube(0.0095, 0.0095, 0.007, '#8a4b33', [x + i * 0.038, 0.142 + n * 0.012, -0.28], 8);
      k.of(METAL).bar([x + i * 0.038, 0.18, -0.28], [x + i * 0.038, 0.3, -0.16], 0.003, INK, 4);
    }
  }
  for (const x of [0.04, 0.48]) k.of(METAL).bar([x, 0, -0.16], [x, 0.34, -0.16], 0.009, STEEL);
  k.bar([0.03, 0.31, -0.16], [0.49, 0.31, -0.16], 0.009, STEEL).fence(
    [
      [-0.02, -0.1],
      [0.86, -0.1],
    ],
    STEEL,
    0.07,
    0.11,
  );
  // solar panels on tilted frames
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 3; i++) {
      const [x, z] = [-0.98 + i * 0.25, -0.18 + r * 0.25];
      const p = new Kit();
      p.of(METAL).add(new THREE.BoxGeometry(0.23, 0.01, 0.15), '#e4e9ea', [0, 0, 0]);
      p.of(GLASS).add(new THREE.BoxGeometry(0.218, 0.008, 0.138), '#1f3f7a', [0, 0.004, 0]);
      p.of(PAINT);
      for (let g = 1; g < 6; g++)
        p.add(new THREE.BoxGeometry(0.0025, 0.004, 0.138), '#9fb4d6', [-0.109 + g * 0.0363, 0.0075, 0]);
      for (let g = 1; g < 4; g++)
        p.add(new THREE.BoxGeometry(0.218, 0.004, 0.0025), '#9fb4d6', [0, 0.0075, -0.069 + g * 0.0345]);
      for (const g of p.parts) g.rotateX(0.5);
      k.join(p, [x, 0.075, z]);
      k.of(METAL)
        .bar([x - 0.07, 0, z - 0.02], [x - 0.07, 0.09, z - 0.03], 0.005, STEEL, 4)
        .bar([x + 0.07, 0, z - 0.02], [x + 0.07, 0.09, z - 0.03], 0.005, STEEL, 4);
    }
  // wind turbines: tapered mast, rounded nacelle, blades shaped like wings
  const rotors = (
    [
      [-0.72, -0.62, 1.4],
      [-0.12, -0.86, 1.66],
      [0.95, -0.76, 1.34],
    ] as const
  ).map(([x, z, h]) => {
    k.of(CONCRETE).tube(0.06, 0.075, 0.025, '#b9b2a4', [x, 0, z], 16);
    k.of(PAINT)
      .tube(0.017, 0.036, h, '#fbfaf5', [x, 0, z], 18)
      .box(0.02, 0.05, 0.012, INK, [x, 0.03, z + 0.032]);
    k.add(new THREE.CapsuleGeometry(0.032, 0.11, 5, 12), '#fbfaf5', [x, h + 0.02, z + 0.02], [HALF, 0, 0]);
    k.box(0.018, 0.018, 0.02, RED, [x, h + 0.05, z - 0.04]);
    const r = new Kit();
    for (let b = 0; b < 3; b++) {
      const g = new THREE.ExtrudeGeometry(
        new THREE.Shape(
          [
            [-0.012, 0.02],
            [-0.016, 0.07],
            [-0.03, 0.13],
            [-0.024, 0.3],
            [-0.008, 0.52],
            [0.002, 0.545],
            [0.008, 0.52],
            [0.013, 0.3],
            [0.014, 0.02],
          ].map(([u, v]) => new THREE.Vector2(u, v)),
        ),
        { depth: 0.018, bevelEnabled: false },
      );
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const twist = 0.55 - p.getY(i);
        p.setZ(i, p.getZ(i) + p.getX(i) * twist);
        // the red tips
      }
      g.computeVertexNormals();
      g.rotateZ((-b / 3) * Math.PI * 2);
      r.add(g, (px, py) => (Math.hypot(px, py) > 0.47 ? RED : '#fbfaf5'));
    }
    r.ball(0.034, '#fbfaf5', [0, 0, 0.008], [1, 1, 1.35]);
    const m = r.mesh(true);
    m.position.set(x, h + 0.02, z + 0.115);
    return m;
  });
  return {
    group: model(
      k.mesh(),
      ...rotors,
      bushes(
        [
          [-0.35, -0.42, 0.075],
          [1.05, 0.05, 0.08],
          [-1.12, 0.16, 0.06],
          [0.35, 0.5, 0.05],
        ],
        '#7a9147',
        31,
      ),
    ),
    tick: (t) => rotors.forEach((r, i) => (r.rotation.z = -t * (0.9 + i * 0.17) - i)),
  };
}

// ---------- Advent: New York ----------
function advent(): Model {
  const k = new Kit();
  // two city blocks: asphalt, kerbs, a crossing
  k.of(PAINT).box(1.98, 0.014, 1.34, TAR, [0, -0.002, -0.02]);
  for (const x of [-0.52, 0.5]) k.of(CONCRETE).box(0.8, 0.024, 1.14, '#c4beb0', [x, 0.004, -0.04]);
  for (let i = 0; i < 5; i++) k.of(PAINT).box(0.02, 0.004, 0.09, WHITE, [-0.086 + i * 0.038, 0.012, 0.46]);
  for (let i = 0; i < 6; i++) k.box(0.008, 0.004, 0.07, YELLOW, [-0.01, 0.012, 0.3 - i * 0.15]);
  const G = 0.028;
  const roofKit = (x: number, z: number, y: number, w: number) => {
    k.of(METAL)
      .box(w * 0.3, 0.045, w * 0.24, '#c9ced0', [x - w * 0.2, y, z - w * 0.14])
      .tube(w * 0.09, w * 0.09, 0.012, PIPE, [x - w * 0.2, y + 0.045, z - w * 0.14], 12);
    k.of(CONCRETE).box(w * 0.26, 0.075, w * 0.26, STONE, [x + w * 0.2, y, z + w * 0.12]);
    k.of(METAL).bar(
      [x + w * 0.2, y + 0.07, z + w * 0.12],
      [x + w * 0.2, y + 0.2, z + w * 0.12],
      0.003,
      INK,
      4,
    );
  };
  const shop = (x: number, z: number, w: number, c: string) => {
    k.of(GLASS).box(w * 0.86, 0.075, 0.012, '#2c4854', [x, G + 0.004, z + 0.004]);
    k.of(PAINT).add(k.block(w * 0.92, 0.01, 0.06), c, [x, G + 0.1, z + 0.026], [0.38, 0, 0]);
  };
  // brick walk-up with a water tank and a fire escape
  k.tower(0.32, 0.32, 0.7, 3, 6, '#b04a35', '#26414f', [-0.62, G, 0.26], {
    kind: BRICK,
    sill: 0.5,
    pier: 0.55,
  });
  k.box(0.35, 0.025, 0.35, '#ddd0b8', [-0.62, G + 0.7, 0.26]);
  shop(-0.62, 0.42, 0.32, '#2f7a57');
  for (let f = 1; f < 6; f++) {
    const y = G + f * (0.7 / 6) + 0.012;
    k.of(METAL).box(0.15, 0.006, 0.045, BLACK, [-0.6, y, 0.444]);
    k.bar([-0.675, y + 0.035, 0.466], [-0.525, y + 0.035, 0.466], 0.003, BLACK, 4);
    if (f < 5)
      k.bar(
        [-0.66 + (f % 2) * 0.12, y, 0.455],
        [-0.54 - (f % 2) * 0.12, y + 0.7 / 6, 0.455],
        0.004,
        BLACK,
        4,
      );
  }
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const)
    k.of(METAL).bar(
      [-0.66 + a * 0.05, G + 0.72, 0.22 + b * 0.05],
      [-0.66 + a * 0.045, G + 0.82, 0.22 + b * 0.045],
      0.006,
      BLACK,
      4,
    );
  k.of(WOOD).tube(0.072, 0.075, 0.13, PLANK, [-0.66, G + 0.82, 0.22], 18);
  k.of(METAL)
    .ring(0.076, 0.003, BLACK, [-0.66, G + 0.86, 0.22])
    .ring(0.075, 0.003, BLACK, [-0.66, G + 0.92, 0.22])
    .cone(0.085, 0.06, '#5d6a70', [-0.66, G + 0.95, 0.22], 18);
  // the glass tower
  k.tower(0.36, 0.34, 1.36, 6, 15, '#dfe7ea', '#2a5f86', [-0.28, G, -0.36], { sill: 0.12, pier: 0.12 });
  k.tower(0.24, 0.22, 0.1, 5, 1, '#dfe7ea', '#2a5f86', [-0.28, G + 1.37, -0.36], { sill: 0.1, pier: 0.14 });
  k.of(METAL).bar([-0.28, 1.5, -0.36], [-0.28, 1.72, -0.36], 0.005, STEEL);
  // a slab in white stone
  k.tower(0.34, 0.34, 1.04, 4, 11, '#ece6d8', '#2c4854', [0.66, G, -0.36], { kind: CONCRETE });
  roofKit(0.66, -0.36, G + 1.05, 0.34);
  // brownstone with a cornice
  k.tower(0.3, 0.3, 0.5, 3, 4, '#c98652', '#31424a', [0.72, G, 0.32], { kind: BRICK, sill: 0.48, pier: 0.5 });
  k.of(PAINT).box(0.34, 0.03, 0.34, '#7a4a2c', [0.72, G + 0.5, 0.32]);
  for (let i = 0; i < 8; i++) k.box(0.014, 0.024, 0.014, '#7a4a2c', [0.576 + i * 0.041, G + 0.478, 0.478]);
  shop(0.72, 0.47, 0.3, RED);
  roofKit(0.72, 0.32, G + 0.53, 0.28);
  k.tower(0.27, 0.3, 0.88, 3, 8, '#b7a78d', '#2e4049', [-0.76, G, -0.36], {
    kind: BRICK,
    sill: 0.46,
    pier: 0.5,
  });
  roofKit(-0.76, -0.36, G + 0.89, 0.28);
  // the one with the setbacks and the spire
  const E: At = [0.28, G, 0.18];
  k.tower(0.42, 0.42, 0.5, 5, 5, '#ddd5c4', '#3b4c54', E, { kind: CONCRETE, sill: 0.3, pier: 0.5 });
  k.tower(0.32, 0.32, 0.62, 4, 7, '#ddd5c4', '#3b4c54', [E[0], G + 0.5, E[2]], {
    kind: CONCRETE,
    sill: 0.3,
    pier: 0.5,
  });
  k.tower(0.22, 0.22, 0.24, 3, 3, '#ddd5c4', '#3b4c54', [E[0], G + 1.12, E[2]], {
    kind: CONCRETE,
    sill: 0.3,
    pier: 0.5,
  });
  for (const [r, y, h] of [
    [0.09, 1.36, 0.07],
    [0.066, 1.43, 0.06],
    [0.044, 1.49, 0.05],
  ] as const)
    k.of(METAL).tube(r * 0.86, r, h, '#cfd6d8', [E[0], G + y, E[2]], 16);
  k.cone(0.03, 0.3, '#cfd6d8', [E[0], G + 1.54, E[2]], 10);
  k.of(LIGHT).box(0.075, 0.07, 0.012, '#ffdf96', [E[0], G, E[2] + 0.21]);
  k.of(PAINT).box(0.12, 0.012, 0.06, '#c9a23a', [E[0], G + 0.09, E[2] + 0.23]);
  // life on the street
  k.car(YELLOW, [-0.05, 0.012, 0.2], 0, 0.95)
    .car(YELLOW, [0.04, 0.012, -0.12], Math.PI, 0.95)
    .car(WHITE, [-0.05, 0.012, -0.35], 0, 0.95)
    .car(BLUE, [0.42, 0.012, 0.6], HALF, 0.95)
    .car(YELLOW, [-0.4, 0.012, 0.6], HALF, 0.95);
  for (const x of [-0.16, 0.14])
    k.of(METAL)
      .bar([x, 0, 0.5], [x, 0.17, 0.5], 0.005, BLACK, 5)
      .of(PAINT)
      .box(0.02, 0.045, 0.018, YELLOW, [x, 0.15, 0.51]);
  return {
    group: model(
      k.mesh(),
      bushes(
        [
          [-0.34, 0.44, 0.055, G + 0.03],
          [0.48, 0.5, 0.045, G + 0.03],
          [-0.86, 0.02, 0.055, G + 0.03],
          [0.9, 0.02, 0.05, G + 0.03],
        ],
        LEAF,
        41,
      ),
    ),
  };
}

// ---------- Zyte: a crawler, on its web ----------
function zyte(): Model {
  const k = new Kit();
  const posts = Array.from({ length: 7 }, (_, i): At => {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    return [Math.cos(a) * 0.95, 0.44 + (i % 2) * 0.05, Math.sin(a) * 0.8];
  });
  // branches rammed into the ground, not poles
  posts.forEach(([x, y, z], i) => {
    k.of(WOOD).rod(
      [
        [x * 1.05, -0.04, z * 1.05],
        [x * 1.03 + 0.012, y * 0.5, z * 1.02],
        [x, y + 0.03, z],
      ],
      [0.034, 0.02],
      DARKWOOD,
      7,
      8,
    );
    k.rod(
      [
        [x * 1.02, y * 0.62, z * 1.02],
        [x * 1.1, y * 0.86, z * 1.06],
        [x * 1.13, y * 1.05, z * 1.1],
      ],
      [0.013, 0.005],
      DARKWOOD,
      4,
      5,
    );
    for (let n = 0; n < 3; n++) k.of(PAINT).ring(0.026, 0.004, '#efe9da', [x, y - 0.012 + n * 0.008, z]);
    k.of(CONCRETE).ball(0.035 + (i % 3) * 0.01, '#9c968a', [x * 1.1, 0.008, z * 1.02 + 0.04], [1.2, 0.7, 1]);
  });
  const hub: At = [0, 0.32, 0];
  const mix = (a: At, b: At, u: number, sag = 0): At => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u - sag,
    a[2] + (b[2] - a[2]) * u,
  ];
  const silk = '#ffffff';
  k.of(PAINT);
  posts.forEach((p, i) => {
    const q = posts[(i + 1) % 7]!;
    k.bar(hub, p, 0.0048, silk, 4);
    for (let r = 1; r <= 9; r++) {
      const u = r * 0.105 + 0.02;
      const [a, b] = [mix(hub, p, u), mix(hub, q, u + 0.008)];
      const mid = mix(mix(a, b, 0.5), hub, 0.07, 0.012 * u);
      k.rod([a, mid, b], 0.003, silk, 4, 3);
      if ((r + i) % 4 === 0) k.of(GLASS).ball(0.0095, '#dff4fb', mid).of(PAINT);
    }
  });
  // what the crawler caught: pages
  for (const [u, i, turn] of [
    [0.62, 0, 0.3],
    [0.7, 2, 1.4],
    [0.55, 4, 2.2],
    [0.78, 5, 0.9],
  ] as const) {
    const p = new Kit();
    p.add(new THREE.BoxGeometry(0.13, 0.006, 0.17), '#fffdf6', [0, 0, 0]);
    p.add(
      new THREE.BoxGeometry(0.13, 0.007, 0.028),
      ['#d93a7c', BLUE, '#2f9e5b', ORANGE][i % 4]!,
      [0, 0.001, -0.071],
    );
    for (let n = 0; n < 5; n++)
      p.add(new THREE.BoxGeometry(n === 4 ? 0.05 : 0.095, 0.007, 0.008), '#98a3a8', [
        n === 4 ? -0.022 : 0,
        0.001,
        -0.035 + n * 0.024,
      ]);
    k.join(p, mix(mix(hub, posts[i]!, u), posts[(i + 1) % 7]!, 0.3, -0.012), turn);
  }
  const s = new Kit();
  const [skin, light, dark] = ['#8a2fa0', '#c65ad6', '#4b1a5c'];
  // abdomen with stripes, waist, head
  s.add(
    new THREE.SphereGeometry(0.165, 28, 20).scale(0.95, 0.88, 1.18),
    (_, y, z) => (y > 0.03 && Math.sin(z * 52) > 0.35 ? light : skin),
    [0, 0.035, -0.17],
  );
  s.ball(0.03, dark, [0, 0.01, -0.36])
    .ball(0.045, dark, [0, 0, 0])
    .ball(0.105, skin, [0, 0.012, 0.1], [1, 0.85, 1.05]);
  for (const u of [-1, 1]) {
    s.of(PAINT)
      .ball(0.037, '#fff', [u * 0.045, 0.064, 0.172])
      .of(GLASS)
      .ball(0.021, BLACK, [u * 0.047, 0.067, 0.196]);
    s.of(PAINT).ball(0.0065, '#fff', [u * 0.047 + 0.008, 0.077, 0.213]);
    s.of(GLASS)
      .ball(0.013, BLACK, [u * 0.082, 0.082, 0.132])
      .ball(0.01, BLACK, [u * 0.02, 0.1, 0.16]);
    s.of(PAINT).rod(
      [
        [u * 0.022, -0.03, 0.18],
        [u * 0.034, -0.052, 0.21],
        [u * 0.018, -0.078, 0.216],
      ],
      [0.014, 0.004],
      dark,
      5,
      6,
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.1 - i * 0.055;
      const spread = 0.2 - i * 0.135;
      const hip: At = [u * 0.05, 0.005, z];
      const knee: At = [u * 0.215, 0.185 - i * 0.008, z + spread * 0.55];
      const shin: At = [u * 0.33, 0.02, z + spread * 0.92];
      const foot: At = [u * 0.385, -0.125, z + spread * 1.12];
      s.rod([hip, mix(hip, knee, 0.55, -0.025), knee], [0.02, 0.013], dark, 5, 7).ball(0.0165, light, knee);
      s.rod([knee, shin, foot], [0.0125, 0.004], dark, 6, 6);
    }
  }
  const spider = s.mesh(true);
  return {
    group: model(
      k.mesh(),
      spider,
      bushes(
        [
          [-0.72, 0.68, 0.055],
          [0.5, -0.82, 0.07],
          [-0.3, -0.9, 0.06],
        ],
        LEAF,
        51,
      ),
    ),
    mouth: spider,
    tick(t) {
      const a = t * 0.35;
      spider.position.set(Math.cos(a) * 0.36, 0.47 + Math.abs(Math.sin(t * 5)) * 0.015, Math.sin(a) * 0.3);
      spider.rotation.y = -a;
    },
  };
}

// ---------- ITA: aeronautics ----------
/** A regional jet, nose towards -z. */
function plane(engine = STEEL) {
  const p = new Kit();
  const tube: [number, number][] = [
    [0.001, 0],
    [0.026, 0.012],
    [0.046, 0.045],
    [0.058, 0.1],
    [0.062, 0.17],
    [0.062, 0.62],
    [0.055, 0.72],
    [0.036, 0.84],
    [0.014, 0.94],
    [0.001, 0.955],
  ];
  p.add(
    new THREE.LatheGeometry(
      tube.map(([r, y]) => new THREE.Vector2(r, y)),
      24,
    ),
    (_, y) => (y > 0.665 ? RED : '#fdfcf8'),
    [0, 0, -0.46],
    [HALF, 0, 0],
  );
  p.of(PAINT).box(0.1245, 0.01, 0.52, RED, [0, -0.012, -0.03]);
  p.of(GLASS);
  for (const u of [-1, 1]) {
    for (let i = 0; i < 11; i++)
      p.add(new THREE.BoxGeometry(0.006, 0.014, 0.012), '#22343d', [u * 0.0605, 0.014, -0.27 + i * 0.042]);
    p.add(
      new THREE.BoxGeometry(0.034, 0.018, 0.022),
      '#22343d',
      [u * 0.021, 0.036, -0.392],
      [0.75, u * 0.5, 0],
    );
  }
  const thick = 0.028;
  p.of(PAINT);
  for (const u of [-1, 1]) {
    // swept wing with the tip turned up, flap line, engine
    p.cut(
      [
        [u * 0.04, -0.12],
        [u * 0.56, 0.1],
        [u * 0.56, 0.155],
        [u * 0.24, 0.085],
        [u * 0.04, 0.1],
      ],
      thick,
      '#e9edee',
      [0, -0.026, -0.03],
      [HALF, 0, 0],
    );
    p.cut(
      [
        [0, 0],
        [0.055, 0],
        [0.085, 0.075],
        [0.05, 0.075],
      ],
      thick * 0.7,
      RED,
      [u * 0.562, -0.028, 0.072],
      [0, -HALF, 0],
    );
    p.of(METAL).add(
      new THREE.CylinderGeometry(0.031, 0.024, 0.13, 18),
      engine,
      [u * 0.19, -0.066, -0.075],
      [-HALF, 0, 0],
    );
    p.of(PAINT)
      .add(
        new THREE.CylinderGeometry(0.025, 0.025, 0.132, 18),
        BLACK,
        [u * 0.19, -0.066, -0.077],
        [-HALF, 0, 0],
      )
      .box(0.01, 0.03, 0.07, '#e9edee', [u * 0.19, -0.045, -0.05]);
    p.cut(
      [
        [u * 0.015, 0],
        [u * 0.2, 0.085],
        [u * 0.2, 0.125],
        [u * 0.015, 0.1],
      ],
      thick * 0.8,
      '#e9edee',
      [0, 0.012, 0.34],
      [HALF, 0, 0],
    );
  }
  p.cut(
    [
      [0, 0],
      [0.16, 0],
      [0.225, 0.19],
      [0.155, 0.19],
    ],
    thick * 0.9,
    RED,
    [0, 0.04, 0.27],
    [0, -HALF, 0],
  );
  return p;
}
function ita(): Model {
  const k = new Kit();
  const turn = 0.18;
  const on = (d: number, side = 0, y = 0): At => [
    d * Math.cos(turn) + side * Math.sin(turn),
    y,
    0.35 - d * Math.sin(turn) + side * Math.cos(turn),
  ];
  // runway: edges, centre line, threshold, numbers' block, lights
  k.of(PAINT).box(2.52, 0.014, 0.42, '#5a5f61', [0, 0.002, 0.35], turn);
  for (let i = 0; i < 9; i++) k.box(0.13, 0.004, 0.016, WHITE, on(-0.94 + i * 0.235, 0, 0.0145), turn);
  for (const s of [-1, 1]) {
    k.box(2.44, 0.004, 0.01, WHITE, on(0, s * 0.192, 0.0145), turn);
    for (let i = 0; i < 6; i++) k.box(0.1, 0.004, 0.02, WHITE, on(s * 1.14, -0.14 + i * 0.056, 0.0145), turn);
    for (let i = 0; i < 9; i++)
      k.of(LIGHT)
        .ball(0.009, '#ffe08a', on(-1.18 + i * 0.295, s * 0.222, 0.016))
        .of(PAINT);
  }
  // apron and taxiway
  k.of(CONCRETE)
    .box(1.5, 0.013, 0.34, '#a9a69c', [-0.32, 0, -0.16])
    .box(0.18, 0.012, 0.3, '#a9a69c', [0.3, 0, 0.12]);
  // hangars: ribbed vaults, sliding doors, one open with a plane's nose out
  for (const [x, open] of [
    [-0.86, false],
    [-0.24, true],
  ] as const) {
    const z = -0.62;
    k.of(RIBBED).add(
      new THREE.CylinderGeometry(0.265, 0.265, 0.52, 28, 1, true, -HALF, Math.PI),
      '#dfe4e3',
      [x, 0.03, z],
      [HALF, Math.PI, Math.PI],
    );
    k.of(PAINT);
    for (const s of [-1, 1]) k.box(0.02, 0.04, 0.52, STONE, [x + s * 0.262, 0, z]);
    for (const o of [-0.26, 0, 0.26])
      k.add(new THREE.TorusGeometry(0.268, 0.008, 5, 24, Math.PI), PIPE, [x, 0.03, z + o]);
    const arch = (r: number) =>
      Array.from({ length: 15 }, (_, i): [number, number] => [
        Math.cos((i / 14) * Math.PI) * r,
        Math.sin((i / 14) * Math.PI) * r,
      ]);
    k.cut(arch(0.255), 0.012, '#cdd4d4', [x, 0.03, z - 0.25]);
    if (open) {
      k.cut(arch(0.24), 0.006, '#20292e', [x, 0.03, z + 0.1]);
      for (const s of [-1, 1]) k.of(RIBBED).box(0.1, 0.19, 0.012, BLUE, [x + s * 0.2, 0, z + 0.27]);
    } else {
      k.cut(arch(0.255), 0.012, '#e8ecea', [x, 0.03, z + 0.25]);
      for (const s of [-1, 1]) k.of(RIBBED).box(0.17, 0.18, 0.014, BLUE, [x + s * 0.087, 0, z + 0.26]);
    }
  }
  k.join(plane(), [-0.24, 0.115, -0.32], Math.PI, 0.52);
  k.of(PAINT)
    .bar([-0.24, 0, -0.14], [-0.24, 0.1, -0.14], 0.005, INK)
    .wheel(0.012, 0.014, BLACK, [-0.24, 0.015, -0.14]);
  for (const s of [-1, 1])
    k.bar([-0.24 + s * 0.05, 0, -0.32], [-0.24 + s * 0.03, 0.1, -0.32], 0.005, INK).wheel(
      0.013,
      0.014,
      BLACK,
      [-0.24 + s * 0.05, 0.015, -0.32],
    );
  // control tower: slanted glass cab, gallery, radar
  const C: At = [0.66, 0, -0.52];
  k.of(CONCRETE).box(0.3, 0.12, 0.24, '#ece6d8', C);
  k.pane(0.09, 0.05, [0.6, 0.07, -0.4]).pane(0.05, 0.05, [0.73, 0.07, -0.4]);
  k.of(CONCRETE).tube(0.05, 0.072, 0.56, '#f3eee2', C, 20);
  for (let i = 0; i < 4; i++) k.pane(0.018, 0.035, [C[0], 0.2 + i * 0.095, C[2] + 0.063 - i * 0.003]);
  k.of(PAINT)
    .tube(0.125, 0.06, 0.06, WHITE, [C[0], 0.53, C[2]], 8)
    .tube(0.15, 0.15, 0.014, STONE, [C[0], 0.59, C[2]], 8);
  k.of(METAL).ring(0.148, 0.003, STEEL, [C[0], 0.64, C[2]]);
  k.of(GLASS).tube(0.148, 0.112, 0.11, '#2d5566', [C[0], 0.604, C[2]], 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.of(PAINT).bar(
      [C[0] + Math.sin(a) * 0.113, 0.604, C[2] + Math.cos(a) * 0.113],
      [C[0] + Math.sin(a) * 0.149, 0.714, C[2] + Math.cos(a) * 0.149],
      0.005,
      WHITE,
      4,
    );
  }
  k.tube(0.166, 0.158, 0.026, RED, [C[0], 0.714, C[2]], 8)
    .of(METAL)
    .bar([C[0] + 0.07, 0.74, C[2]], [C[0] + 0.07, 0.92, C[2]], 0.004, STEEL);
  // windsock, fuel truck, parked cars
  k.of(PAINT).bar([1.12, 0, -0.12], [1.12, 0.32, -0.12], 0.007, WHITE);
  for (let i = 0; i < 4; i++)
    k.add(
      new THREE.CylinderGeometry(0.034 - i * 0.005, 0.029 - i * 0.005, 0.048, 12, 1, true),
      i % 2 ? WHITE : ORANGE,
      [1.15 + i * 0.047, 0.3 - i * 0.008, -0.12],
      [0, 0, HALF + 0.17],
    );
  k.car(YELLOW, [0.3, 0.012, -0.2], 1.2).car(WHITE, [0.95, 0, -0.42], 0.4).car(RED, [0.98, 0, -0.62], 0.3);
  const radar = new Kit();
  radar.of(METAL).bar([0, 0, 0], [0, 0.04, 0], 0.007, STEEL);
  radar
    .of(PAINT)
    .add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 14, 1, true, -0.6, 1.2), RED, [0, 0.055, -0.1]);
  const dish = radar.mesh(true);
  dish.position.set(C[0] - 0.02, 0.74, C[2]);
  const p = plane().mesh(true);
  return {
    group: model(
      k.mesh(),
      p,
      dish,
      bushes(
        [
          [-1.22, -0.5, 0.075],
          [0.1, -0.86, 0.07],
          [1.0, 0.72, 0.05],
          [-0.55, 0.82, 0.05],
        ],
        LEAF,
        61,
      ),
    ),
    mouth: p,
    tick(t) {
      const a = t * 0.24;
      p.position.set(Math.cos(a) * 2.0, 1.75 + Math.sin(a * 2) * 0.14, Math.sin(a) * 1.5);
      p.rotation.set(0, -a + Math.PI, 0.32, 'YXZ');
      dish.rotation.y = t * 1.4;
    },
  };
}

// ---------- University of Chicago: counting fish ----------
/** Swims towards +x. `coat` colours it by position: u along the body (-1 tail, 1 nose), v up. */
function fishShape(coat: (u: number, v: number) => string, fin: string, s: number, tall: number) {
  const f = new Kit();
  const g = new THREE.SphereGeometry(1, 30, 20);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    // full at the shoulders, thin at the tail
    const k = x < 0 ? 1 - 0.72 * (-x) ** 1.5 : 1 - 0.12 * x * x;
    p.setXYZ(i, x * 0.2 * s, y * 0.105 * tall * k * s, z * 0.062 * k * s);
  }
  g.computeVertexNormals();
  f.add(g, (x, y) => coat(x / (0.2 * s), y / (0.105 * tall * s)));
  const d = 0.024;
  const cut = (pts: [number, number][], at: At, turn: At = [0, 0, 0]) =>
    f.cut(
      pts.map(([x, y]): [number, number] => [x * s, y * s]),
      d * s,
      fin,
      at.map((v) => v * s) as At,
      turn,
    );
  cut(
    [
      [0, -0.02],
      [0, 0.02],
      [-0.06, 0.07],
      [-0.13, 0.115],
      [-0.105, 0.03],
      [-0.095, 0],
      [-0.105, -0.03],
      [-0.13, -0.115],
      [-0.06, -0.07],
    ],
    [-0.17, 0, 0],
  );
  cut(
    [
      [0.07, 0],
      [0.03, 0.055],
      [-0.04, 0.062],
      [-0.11, 0.03],
      [-0.12, -0.012],
    ],
    [0, 0.092 * tall, 0],
  );
  cut(
    [
      [0.0, 0],
      [-0.035, -0.05],
      [-0.085, -0.045],
      [-0.08, 0.012],
    ],
    [-0.01, -0.088 * tall, 0],
  );
  for (const u of [-1, 1]) {
    cut(
      [
        [0, 0.012],
        [-0.05, 0.03],
        [-0.085, 0.004],
        [-0.055, -0.03],
        [0, -0.012],
      ],
      [0.07, -0.022, u * 0.062],
      [0, u * 0.6, u * 0.3],
    );
    f.ball(0.017 * s, '#fff', [0.137 * s, 0.022 * s, u * 0.038 * s])
      .of(GLASS)
      .ball(0.0105 * s, BLACK, [0.143 * s, 0.023 * s, u * 0.047 * s])
      .of(PAINT);
  }
  return f.mesh(true);
}
function uchicago(): Model {
  const k = new Kit();
  // jetty: planks on piles, with a mooring rope
  const J = 0.25;
  const on = (d: number, side = 0, y = 0): At => [
    0.72 + d * Math.cos(J) + side * Math.sin(J),
    y,
    0.12 - d * Math.sin(J) + side * Math.cos(J),
  ];
  for (let i = 0; i < 15; i++)
    k.of(WOOD).add(k.block(0.045, 0.016, 0.21), i % 3 ? PLANK : '#9d7447', on(-0.36 + i * 0.0515, 0, 0.05), [
      0,
      J,
      0,
    ]);
  for (const s of [-1, 1]) {
    k.box(0.76, 0.02, 0.018, DARKWOOD, on(0, s * 0.085, 0.022), J);
    for (const d of [-0.34, -0.05, 0.24]) k.tube(0.016, 0.018, 0.33, DARKWOOD, on(d, s * 0.1, -0.2), 9);
  }
  k.of(PAINT)
    .rod([on(-0.34, -0.1, 0.11), on(-0.2, -0.1, 0.07), on(-0.05, -0.1, 0.11)], 0.005, '#efe3c2', 8, 5)
    .rod([on(-0.05, -0.1, 0.11), on(0.1, -0.1, 0.07), on(0.24, -0.1, 0.11)], 0.005, '#efe3c2', 8, 5);
  // the camera on its tripod, looking at the water, and the computer that counts
  const cam = on(-0.24, 0, 0.36);
  for (const a of [0.4, 2.5, 4.6])
    k.of(METAL).bar(
      [cam[0], 0.33, cam[2]],
      [cam[0] + Math.cos(a) * 0.085, 0.055, cam[2] + Math.sin(a) * 0.085],
      0.0065,
      BLACK,
    );
  k.of(PAINT)
    .box(0.13, 0.075, 0.07, INK, [cam[0], 0.34, cam[2]], J)
    .box(0.05, 0.022, 0.05, INK, [cam[0] + 0.02, 0.415, cam[2]], J);
  k.of(METAL).add(
    new THREE.CylinderGeometry(0.032, 0.036, 0.075, 18),
    '#59646a',
    [cam[0] - 0.09, 0.372, cam[2] + 0.022],
    [0, J, HALF],
  );
  k.of(GLASS).add(
    new THREE.CylinderGeometry(0.027, 0.027, 0.078, 18),
    '#4d9fc4',
    [cam[0] - 0.092, 0.372, cam[2] + 0.023],
    [0, J, HALF],
  );
  k.of(LIGHT).ball(0.007, '#ff3b2f', [cam[0] + 0.045, 0.408, cam[2] + 0.034]);
  const desk = on(0.1, -0.02, 0.058);
  k.of(WOOD).box(0.13, 0.09, 0.1, '#c49a63', desk, J);
  k.of(METAL).box(0.1, 0.006, 0.07, '#d5dadc', [desk[0], 0.148, desk[2]], J);
  k.of(PAINT).add(
    new THREE.BoxGeometry(0.1, 0.068, 0.006),
    '#d5dadc',
    [desk[0] + 0.012, 0.185, desk[2] - 0.042],
    [-0.25, J, 0],
  );
  k.of(LIGHT).add(
    new THREE.BoxGeometry(0.088, 0.056, 0.007),
    '#7fd0e8',
    [desk[0] + 0.012, 0.185, desk[2] - 0.0405],
    [-0.25, J, 0],
  );
  // lily pads, reeds, stones round the bank
  const r = rng(12);
  for (const [x, z, s] of [
    [-0.75, 0.12, 1],
    [-0.62, 0.28, 0.7],
    [0.12, -0.92, 0.9],
    [-0.05, -0.98, 0.7],
    [-0.82, -0.12, 0.7],
    [0.2, 0.35, 0.8],
  ] as const) {
    k.of(PAINT).add(
      new THREE.CylinderGeometry(0.075 * s, 0.07 * s, 0.007, 20, 1, false, 0.3, 5.7),
      '#5f9a4a',
      [x, -0.012, z],
      [0, x * 9, 0],
    );
    if (s > 0.85)
      for (let i = 0; i < 6; i++)
        k.add(
          new THREE.SphereGeometry(0.02, 8, 6)
            .scale(1, 0.5, 0.45)
            .translate(0.018, 0, 0)
            .rotateZ(0.6)
            .rotateY(i * 1.05),
          i % 2 ? '#f6a9c4' : '#fbd6e2',
          [x, 0.004, z],
        );
  }
  for (const [cx, cz] of [
    [-1.05, -0.62],
    [0.55, -0.92],
    [-0.75, 0.6],
  ] as const)
    for (let i = 0; i < 7; i++) {
      const [x, z] = [cx + (r() - 0.5) * 0.2, cz + (r() - 0.5) * 0.14];
      const h = 0.2 + r() * 0.13;
      const tip: At = [x + (r() - 0.5) * 0.06, h, z];
      k.of(PAINT).rod([[x, -0.05, z], [x, h * 0.5, z], tip], [0.007, 0.004], '#6f9045', 4, 4);
      if (i % 2) k.add(new THREE.CapsuleGeometry(0.011, 0.045, 3, 8), DARKWOOD, [tip[0], h - 0.01, z]);
    }
  for (let i = 0; i < 15; i++) {
    const a = 0.9 + (i / 15) * 4.6;
    k.of(CONCRETE).ball(
      0.035 + r() * 0.035,
      r() > 0.5 ? '#a19b8d' : '#8c877b',
      [-0.15 + Math.cos(a) * 1.2, 0.0, -0.35 + Math.sin(a) * 1.0],
      [1.2, 0.7, 1],
    );
  }
  // the detector's red boxes follow the fish
  const boxed = new THREE.LineBasicMaterial({ color: '#ff2a1f' });
  const fish = (
    [
      [
        (u: number) =>
          [0.52, -0.05, -0.62].some((b) => Math.abs(u - b) < 0.1)
            ? '#fff'
            : [0.52, -0.05, -0.62].some((b) => Math.abs(u - b) < 0.145)
              ? BLACK
              : ORANGE,
        ORANGE,
        1.5,
        1,
        0.5,
        0,
      ],
      [
        (u: number, v: number) => (u > 0.55 ? '#ffe27a' : v < -0.45 ? '#ffe27a' : YELLOW),
        '#f59d1c',
        1.1,
        1.5,
        0.33,
        2.1,
      ],
      [
        (u: number, v: number) =>
          Math.sin(u * 7 + v * 2.4) + Math.cos(v * 4 - u * 5) > 0.75 ? '#e2432c' : '#fbf8f1',
        '#f7e8dd',
        1.3,
        0.95,
        0.62,
        4.2,
      ],
    ] as const
  ).map(([coat, fin, s, tall, rad, phase]) => {
    const g = new THREE.Group();
    const box = new THREE.BoxGeometry(0.58 * s, 0.3 * s * tall, 0.2 * s);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(box), boxed);
    outline.position.set(-0.045 * s, 0.01, 0);
    g.add(fishShape(coat, fin, s, tall), outline);
    g.userData = { r: rad, phase };
    return g;
  });
  return {
    group: model(k.mesh(), ...fish),
    tick(t) {
      for (const f of fish) {
        const a = t * 0.4 + f.userData.phase;
        f.position.set(
          -0.22 + Math.cos(a) * f.userData.r,
          0.05 + Math.sin(a * 2.3) * 0.06,
          -0.32 + Math.sin(a) * f.userData.r * 0.7,
        );
        // the body swings as it swims
        f.rotation.set(0, -a - HALF + Math.sin(t * 5 + f.userData.phase) * 0.09, Math.cos(a * 2.3) * 0.1);
      }
    },
  };
}

// ---------- FIU: the mangroves and the survey boat ----------
/** An unmanned catamaran: hulls, solar deck, electronics, mast with camera and GPS. Bow towards +z. */
function surveyBoat() {
  const b = new Kit();
  for (const x of [-0.15, 0.15]) {
    // a hull: round below, flat on top, pointed and rising at the bow
    const g = new THREE.CapsuleGeometry(0.05, 0.5, 6, 14, 12).rotateX(HALF);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const bow = Math.max(0, (pz - 0.12) / 0.18);
      p.setXYZ(
        i,
        px * (1 - Math.min(0.92, bow * 0.62)),
        Math.min(0.03, py) + bow * bow * 0.022,
        pz + bow * 0.03,
      );
    }
    g.computeVertexNormals();
    b.of(PAINT).add(g, (_, y) => (y < -0.012 ? '#f3efe4' : YELLOW), [x, 0.045, 0]);
    b.of(METAL)
      .box(0.02, 0.055, 0.04, INK, [x, 0.0, -0.31])
      .wheel(0.016, 0.05, STEEL, [x, -0.004, -0.33], 'z', 12);
    b.of(PAINT);
    for (const z of [-0.13, 0.13]) b.box(0.022, 0.045, 0.022, INK, [x, 0.07, z]);
  }
  for (const z of [-0.13, 0.13]) b.of(METAL).bar([-0.17, 0.108, z], [0.17, 0.108, z], 0.009, STEEL, 8);
  b.of(PAINT).box(0.33, 0.014, 0.36, '#39464d', [0, 0.112, 0]);
  // solar panel aft
  b.of(METAL)
    .box(0.29, 0.01, 0.15, '#dfe5e6', [0, 0.132, -0.095])
    .of(GLASS)
    .box(0.275, 0.008, 0.136, '#1f3f7a', [0, 0.136, -0.095]);
  for (let i = 1; i < 6; i++)
    b.of(PAINT).add(new THREE.BoxGeometry(0.003, 0.003, 0.136), '#9fb4d6', [
      -0.1375 + i * 0.0458,
      0.1455,
      -0.095,
    ]);
  b.add(new THREE.BoxGeometry(0.275, 0.003, 0.003), '#9fb4d6', [0, 0.1455, -0.095]);
  // the box with the computer: lid, latches, stripe
  b.box(0.15, 0.075, 0.12, '#f8f5ec', [0.045, 0.126, 0.085]).box(
    0.158,
    0.02,
    0.128,
    '#dcd7ca',
    [0.045, 0.2, 0.085],
  );
  for (const x of [0.0, 0.09]) b.of(METAL).box(0.014, 0.026, 0.008, PIPE, [x, 0.186, 0.148]);
  b.of(PAINT).box(0.152, 0.014, 0.122, RED, [0.045, 0.15, 0.085]);
  // sonar pod, coiled cable
  b.of(METAL)
    .tube(0.022, 0.026, 0.05, INK, [-0.105, 0.126, 0.105], 14)
    .of(PAINT)
    .ring(0.026, 0.006, ORANGE, [-0.105, 0.13, 0.05])
    .ring(0.021, 0.006, ORANGE, [-0.105, 0.138, 0.05]);
  // mast: camera, GPS mushroom, light, whip aerial, flag
  b.of(METAL)
    .bar([0, 0.12, 0.005], [0, 0.46, 0.005], 0.008, STEEL, 8)
    .bar([-0.08, 0.36, 0.005], [0.08, 0.36, 0.005], 0.0055, STEEL);
  b.bar([0, 0.3, 0.005], [-0.09, 0.126, -0.01], 0.003, INK, 4).bar(
    [0, 0.3, 0.005],
    [0.09, 0.126, -0.01],
    0.003,
    INK,
    4,
  );
  b.of(PAINT)
    .tube(0.024, 0.024, 0.012, WHITE, [-0.08, 0.362, 0.005], 14)
    .dome(0.024, WHITE, [-0.08, 0.374, 0.005], 0.7);
  b.box(0.034, 0.028, 0.045, INK, [0.08, 0.364, 0.012])
    .of(GLASS)
    .wheel(0.011, 0.014, '#4d9fc4', [0.08, 0.378, 0.036], 'z', 12);
  b.of(LIGHT).ball(0.017, '#ff3b2f', [0, 0.474, 0.005]);
  b.of(PAINT)
    .bar([0.13, 0.12, -0.16], [0.145, 0.42, -0.18], 0.0028, BLACK, 4)
    .cut(
      [
        [0, 0],
        [-0.085, 0.022],
        [0, 0.048],
      ],
      0.004,
      ORANGE,
      [0.142, 0.36, -0.176],
    );
  return b.mesh(true);
}
/** Stands on one leg; `s` 1 is about 0.2 high. */
function flamingo(k: Kit, [x, y, z]: At, turn: number, s: number, feeding: boolean) {
  const f = new Kit();
  const [pink, deep] = ['#f58ba0', '#e8607c'];
  f.of(PAINT).add(
    new THREE.SphereGeometry(0.036, 14, 10).scale(0.8, 0.78, 1.35),
    pink,
    [0, 0.135, 0],
    [-0.25, 0, 0],
  );
  f.add(
    new THREE.SphereGeometry(0.03, 12, 8).scale(0.3, 0.7, 1.45),
    deep,
    [0.023, 0.142, -0.012],
    [-0.3, 0, 0],
  ).add(
    new THREE.SphereGeometry(0.03, 12, 8).scale(0.3, 0.7, 1.45),
    deep,
    [-0.023, 0.142, -0.012],
    [-0.3, 0, 0],
  );
  f.cone(0.016, 0.045, deep, [0, 0.115, -0.05], 8);
  f.rod(
    feeding
      ? [
          [0, 0.145, 0.035],
          [0, 0.19, 0.07],
          [0, 0.15, 0.105],
          [0, 0.07, 0.1],
          [0, 0.03, 0.105],
        ]
      : [
          [0, 0.145, 0.035],
          [0, 0.17, 0.072],
          [0, 0.215, 0.05],
          [0, 0.255, 0.05],
          [0, 0.265, 0.075],
        ],
    [0.011, 0.0075],
    pink,
    12,
    7,
  );
  const h: At = feeding ? [0, 0.026, 0.107] : [0, 0.264, 0.078];
  f.ball(0.0135, pink, h).rod(
    feeding ? [h, [0, 0.008, 0.103], [0, -0.004, 0.092]] : [h, [0, 0.262, 0.098], [0, 0.248, 0.108]],
    [0.007, 0.003],
    '#2b2f33',
    5,
    5,
  );
  f.bar([0.008, 0.11, 0], [0.004, -0.02, 0.004], 0.0036, deep, 5);
  if (feeding) f.bar([-0.012, 0.11, 0], [-0.014, -0.02, 0.012], 0.0036, deep, 5);
  else
    f.bar([-0.01, 0.11, 0.004], [-0.012, 0.06, 0.03], 0.0036, deep, 5).bar(
      [-0.012, 0.06, 0.03],
      [-0.006, 0.05, -0.012],
      0.0034,
      deep,
      5,
    );
  k.join(f, [x, y, z], turn, s);
}
function fiu(): Model {
  const k = new Kit();
  const grove = tint(
    mergeGeometries(
      (
        [
          [-0.75, -0.32, 1.12],
          [-0.33, -0.66, 1.3],
          [0.14, -0.38, 1.05],
          [-0.22, 0.03, 1.15],
          [0.55, -0.62, 1.12],
          [-0.88, 0.3, 0.85],
        ] as [number, number, number][]
      ).map((m, i) => mangrove(m, 70 + i * 7)),
    ),
    '#4c8748',
  );
  const r = rng(9);
  // seedlings, driftwood, shells and stones
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-0.55 + r() * 0.95, 0.34 + r() * 0.42];
    k.of(PAINT).bar([x, 0, z], [x + 0.008, 0.07, z], 0.004, '#6b4a35', 4);
    for (const a of [0.4, 2.4, 4.4])
      k.add(
        new THREE.SphereGeometry(0.022, 7, 5)
          .scale(1, 0.35, 0.55)
          .translate(0.018, 0, 0)
          .rotateZ(0.5)
          .rotateY(a),
        '#6fa553',
        [x + 0.008, 0.07, z],
      );
  }
  k.of(WOOD)
    .rod(
      [
        [0.18, 0.012, 0.62],
        [0.36, 0.034, 0.57],
        [0.56, 0.018, 0.6],
      ],
      [0.024, 0.012],
      '#b3a184',
      7,
      7,
    )
    .rod(
      [
        [0.38, 0.03, 0.57],
        [0.42, 0.08, 0.53],
        [0.48, 0.1, 0.52],
      ],
      [0.011, 0.004],
      '#b3a184',
      4,
      5,
    );
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.283;
    const d = 0.72 + r() * 0.22;
    k.of(r() > 0.4 ? CONCRETE : PAINT).ball(
      0.012 + r() * 0.026,
      ['#a9a294', '#cfc6b2', '#f3e5d8', '#8f897c'][Math.floor(r() * 4)]!,
      [Math.cos(a) * d, 0.004, Math.sin(a) * d * 0.95],
      [1.2, 0.65, 1],
    );
  }
  k.add(new THREE.ConeGeometry(0.02, 0.05, 9), '#f4c9a8', [-0.1, 0.012, 0.72], [1.3, 0.4, 0]);
  flamingo(k, [0.38, 0, 0.22], -0.7, 1.15, false);
  flamingo(k, [0.18, 0, 0.36], 0.5, 1.05, true);
  flamingo(k, [-0.62, 0, 0.62], 1.9, 1.1, false);
  const boat = surveyBoat();
  return {
    group: model(k.mesh(), plant(grove), boat),
    mouth: boat,
    tick(t) {
      const a = Math.sin(t * 0.16) * 0.9;
      boat.position.set(
        -0.1 + Math.sin(a) * 1.38,
        -0.125 + Math.sin(t * 1.3) * 0.01,
        0.35 + Math.cos(a) * 1.02,
      );
      boat.rotation.set(
        Math.sin(t * 0.9) * 0.03,
        a + (Math.cos(t * 0.16) > 0 ? HALF : -HALF),
        Math.sin(t * 1.1) * 0.045,
      );
    },
  };
}

// ---------- Carino Ingredientes: the factory ----------
function carino(): Model {
  const k = new Kit();
  k.of(CONCRETE).box(1.95, 0.016, 1.0, '#b3aea2', [0.05, -0.002, 0.12]);
  // silos: ribbed steel, hoops, cones, a catwalk along the top
  for (let i = 0; i < 3; i++) {
    const x = -0.72 + i * 0.36;
    for (let n = 0; n < 6; n++) {
      const a = (n / 6) * Math.PI * 2 + 0.5;
      k.of(METAL).bar(
        [x + Math.cos(a) * 0.14, 0, -0.45 + Math.sin(a) * 0.14],
        [x + Math.cos(a) * 0.14, 0.14, -0.45 + Math.sin(a) * 0.14],
        0.009,
        PIPE,
      );
    }
    k.of(METAL).tube(0.158, 0.04, 0.09, '#cfd6d7', [x, 0.05, -0.45], 26);
    k.of(RIBBED).tube(0.16, 0.16, 0.6, i === 1 ? '#dfe7e7' : '#f1efe8', [x, 0.14, -0.45], 28);
    k.of(PAINT).tube(0.1625, 0.1625, 0.075, BLUE, [x, 0.52, -0.45], 28);
    k.of(METAL);
    for (const y of [0.16, 0.34, 0.47, 0.64]) k.ring(0.162, 0.005, PIPE, [x, y, -0.45]);
    k.cone(0.172, 0.13, '#b9c2c4', [x, 0.74, -0.45], 28).tube(
      0.026,
      0.026,
      0.04,
      STEEL,
      [x, 0.85, -0.45],
      12,
    );
  }
  for (const o of [-0.03, 0.03])
    k.of(METAL)
      .bar([-0.86, 0.9, -0.45 + o], [0.56, 0.9, -0.45 + o], 0.006, STEEL)
      .bar([-0.86, 0.965, -0.45 + o], [0.56, 0.965, -0.45 + o], 0.004, YELLOW);
  k.box(1.42, 0.008, 0.07, PIPE, [-0.15, 0.898, -0.45]);
  for (let i = 0; i < 11; i++)
    for (const o of [-0.03, 0.03])
      k.bar([-0.86 + i * 0.142, 0.9, -0.45 + o], [-0.86 + i * 0.142, 0.965, -0.45 + o], 0.0035, YELLOW, 4);
  k.of(METAL).rod(
    [
      [0.5, 0.9, -0.45],
      [0.56, 0.84, -0.4],
      [0.56, 0.6, -0.2],
      [0.54, 0.42, -0.06],
    ],
    0.024,
    STEEL,
    16,
    10,
  );
  for (const o of [-0.013, 0.013])
    k.bar([-0.72 + 0.165 + o, 0.02, -0.4], [-0.72 + 0.165 + o, 0.9, -0.4], 0.0035, PIPE, 4);
  for (let i = 0; i < 24; i++)
    k.bar([-0.57, 0.04 + i * 0.036, -0.4], [-0.54, 0.04 + i * 0.036, -0.4], 0.0026, PIPE, 3);
  // the hall: brick below, ribbed sheet above, a saw-tooth roof with glass facing the light
  const [W, D, X, Z] = [1.36, 0.58, 0.22, 0.18];
  k.of(BRICK)
    .box(W, 0.12, D, '#b65a41', [X, 0.01, Z])
    .of(RIBBED)
    .box(W - 0.01, 0.18, D - 0.01, '#f4efe4', [X, 0.13, Z]);
  for (let i = 0; i < 4; i++) {
    const [x0, w] = [X - W / 2 + (i * W) / 4, W / 4];
    k.of(PAINT).cut(
      [
        [0, 0],
        [w, 0],
        [0, 0.17],
      ],
      D - 0.012,
      '#f4efe4',
      [x0, 0.305, Z],
    );
    k.of(RIBBED).add(
      k.block(Math.hypot(w, 0.17) + 0.02, 0.018, D + 0.04),
      RED,
      [x0 + w / 2 + 0.004, 0.305 + 0.092, Z],
      [0, 0, -Math.atan2(0.17, w)],
    );
    k.of(GLASS).add(new THREE.BoxGeometry(0.01, 0.13, D - 0.06), '#7fb6c9', [x0 - 0.004, 0.385, Z]);
    for (let n = 0; n < 6; n++)
      k.of(PAINT).add(new THREE.BoxGeometry(0.014, 0.14, 0.008), WHITE, [
        x0 - 0.005,
        0.385,
        Z - D / 2 + 0.04 + n * 0.1,
      ]);
  }
  for (const i of [0, 1, 4, 5]) k.pane(0.12, 0.075, [X - 0.56 + i * 0.225, 0.2, Z + D / 2]);
  // loading dock: two doors, a canopy, a truck backing in
  for (const x of [X - 0.115, X + 0.115])
    k.of(PAINT)
      .box(0.17, 0.19, 0.012, '#39464d', [x, 0.012, Z + D / 2])
      .of(RIBBED)
      .box(0.15, 0.175, 0.018, '#c7cdce', [x, 0.012, Z + D / 2]);
  k.of(PAINT).box(0.48, 0.016, 0.1, BLUE, [X, 0.225, Z + D / 2 + 0.05]);
  const t = new Kit();
  t.of(RIBBED)
    .box(0.13, 0.13, 0.27, '#fffdf6', [0, 0.05, -0.05])
    .of(PAINT)
    .box(0.132, 0.02, 0.272, BLUE, [0, 0.1, -0.05]);
  t.box(0.12, 0.1, 0.085, RED, [0, 0.035, 0.14])
    .of(GLASS)
    .box(0.105, 0.04, 0.09, '#24343d', [0, 0.088, 0.142])
    .of(PAINT)
    .box(0.1, 0.02, 0.36, INK, [0, 0.03, 0]);
  for (const z of [-0.13, -0.085, 0.14])
    for (const s of [-1, 1])
      t.wheel(0.026, 0.022, BLACK, [s * 0.055, 0.026, z], 'x', 14).wheel(
        0.012,
        0.024,
        STEEL,
        [s * 0.055, 0.026, z],
        'x',
        8,
      );
  k.join(t, [X + 0.115, 0.012, Z + D / 2 + 0.24], 0);
  // chimney in brick, with its bands
  k.of(BRICK).tube(0.042, 0.062, 0.86, '#b65a41', [0.94, 0.01, -0.34], 18).of(PAINT);
  for (const y of [0.66, 0.78])
    k.tube(0.049 - (y - 0.66) * 0.02, 0.0505 - (y - 0.66) * 0.02, 0.05, WHITE, [0.94, y, -0.34], 18);
  k.of(CONCRETE).tube(0.052, 0.048, 0.03, STONE, [0.94, 0.86, -0.34], 18);
  // stainless tanks and their pipes
  for (const x of [0.62, 0.8]) {
    k.of(METAL)
      .tube(0.065, 0.065, 0.24, '#dfe5e6', [x, 0.05, -0.32], 20)
      .dome(0.065, '#dfe5e6', [x, 0.29, -0.32], 0.5)
      .ring(0.067, 0.004, PIPE, [x, 0.2, -0.32]);
    k.rod(
      [
        [x, 0.32, -0.32],
        [x, 0.38, -0.32],
        [x, 0.38, -0.2],
        [x, 0.3, -0.12],
      ],
      0.009,
      PIPE,
      10,
      6,
    );
  }
  // pallets with sacks and boxes, a forklift
  for (const [x, z, n] of [
    [-0.66, 0.42, 3],
    [-0.66, 0.22, 2],
    [-0.82, 0.34, 2],
  ] as const) {
    k.of(WOOD).box(0.14, 0.018, 0.12, PLANK, [x, 0.014, z]);
    for (let l = 0; l < n; l++)
      for (const [a, b] of [
        [-0.033, -0.028],
        [0.033, -0.028],
        [-0.033, 0.028],
        [0.033, 0.028],
      ] as const)
        k.of(PAINT).add(
          new THREE.SphereGeometry(0.036, 10, 7).scale(0.95, 0.5, 0.8),
          l % 2 ? '#f0e3c8' : '#e4d2ae',
          [x + a, 0.05 + l * 0.032, z + b],
        );
  }
  k.of(PAINT)
    .box(0.07, 0.05, 0.1, ORANGE, [-0.46, 0.024, 0.5])
    .box(0.066, 0.01, 0.06, INK, [-0.46, 0.13, 0.49]);
  for (const s of [-1, 1]) {
    k.bar([-0.46 + s * 0.03, 0.07, 0.465], [-0.46 + s * 0.03, 0.135, 0.47], 0.004, INK)
      .bar([-0.46 + s * 0.02, 0.02, 0.557], [-0.46 + s * 0.02, 0.17, 0.557], 0.005, INK)
      .box(0.01, 0.006, 0.07, INK, [-0.46 + s * 0.02, 0.03, 0.59]);
    for (const z of [0.47, 0.53]) k.wheel(0.017, 0.016, BLACK, [-0.46 + s * 0.034, 0.018, z], 'x', 12);
  }
  return {
    group: model(
      k.mesh(),
      bushes(
        [
          [-1.0, 0.0, 0.075],
          [1.04, 0.05, 0.08],
          [1.0, 0.5, 0.06],
          [-0.98, 0.58, 0.055],
        ],
        LEAF,
        71,
      ),
    ),
  };
}

// ---------- the school at the end of the bus route ----------
function school(): Model {
  const k = new Kit();
  const [wall, trim] = ['#c4694a', '#fbf6ea'];
  k.of(CONCRETE).box(1.24, 0.022, 0.54, STONE, [0, 0, -0.1]);
  k.of(BRICK).box(1.16, 0.3, 0.44, wall, [0, 0.02, -0.1]);
  k.of(PAINT).box(1.17, 0.016, 0.45, trim, [0, 0.165, -0.1]).box(1.2, 0.026, 0.48, trim, [0, 0.318, -0.1]);
  k.of(TILES).add(
    new THREE.CylinderGeometry(0.42, 0.72, 0.12, 4).rotateY(Math.PI / 4).scale(1.14, 1, 0.46),
    '#56626a',
    [0, 0.402, -0.1],
  );
  for (const x of [-0.5, -0.38, -0.26, 0.26, 0.38, 0.5])
    for (const y of [0.1, 0.245]) k.pane(0.07, 0.085, [x, y, 0.12]);
  for (const s of [-1, 1])
    for (const z of [-0.22, -0.1, 0.02])
      for (const y of [0.1, 0.245]) k.pane(0.065, 0.085, [s * 0.58, y, z], s * HALF);
  // entrance, clock and bell tower
  k.of(BRICK)
    .box(0.3, 0.44, 0.52, wall, [0, 0.02, -0.08])
    .of(PAINT)
    .box(0.32, 0.02, 0.54, trim, [0, 0.45, -0.08]);
  k.of(TILES).roof(0.32, 0.15, 0.5, '#56626a', trim, [0, 0.468, -0.08]);
  k.of(PAINT).box(0.16, 0.2, 0.014, trim, [0, 0.02, 0.182]);
  for (const s of [-1, 1]) {
    k.of(WOOD)
      .box(0.06, 0.165, 0.016, '#8a2f22', [s * 0.032, 0.02, 0.186])
      .of(GLASS)
      .box(0.032, 0.05, 0.02, '#2d5566', [s * 0.032, 0.11, 0.186]);
    k.of(PAINT).tube(0.012, 0.013, 0.22, trim, [s * 0.11, 0.03, 0.26], 12);
  }
  k.box(0.27, 0.022, 0.12, trim, [0, 0.25, 0.23]);
  for (let i = 0; i < 3; i++)
    k.of(CONCRETE).box(0.28 + i * 0.05, 0.013, 0.12 + i * 0.04, STONE, [
      0,
      0.026 - i * 0.013,
      0.23 + i * 0.02,
    ]);
  k.of(PAINT)
    .wheel(0.056, 0.014, trim, [0, 0.36, 0.186], 'z', 28)
    .wheel(0.047, 0.018, '#fff', [0, 0.36, 0.186], 'z', 28);
  k.box(0.005, 0.034, 0.003, BLACK, [0, 0.36, 0.197]).add(
    new THREE.BoxGeometry(0.026, 0.005, 0.003),
    BLACK,
    [0.012, 0.36, 0.197],
  );
  k.box(0.12, 0.05, 0.12, trim, [0, 0.58, -0.08]);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) k.box(0.014, 0.1, 0.014, trim, [a * 0.046, 0.63, -0.08 + b * 0.046]);
  k.of(METAL).add(new THREE.CylinderGeometry(0.014, 0.032, 0.05, 14), '#d0a02c', [0, 0.685, -0.08]);
  k.of(TILES).add(new THREE.ConeGeometry(0.1, 0.1, 4).rotateY(Math.PI / 4), '#56626a', [0, 0.78, -0.08]);
  // flag, bus stop, bench, and the children waiting with their bags
  k.of(METAL)
    .bar([0.42, 0, 0.36], [0.42, 0.78, 0.36], 0.007, '#e4e8e8', 8)
    .ball(0.012, YELLOW, [0.42, 0.79, 0.36]);
  k.of(PAINT)
    .cut(
      [
        [0, 0],
        [0.2, 0.01],
        [0.2, 0.14],
        [0, 0.13],
      ],
      0.005,
      '#2f9e5b',
      [0.425, 0.64, 0.36],
    )
    .cut(
      [
        [0.03, 0.07],
        [0.1, 0.022],
        [0.17, 0.075],
        [0.1, 0.12],
      ],
      0.007,
      YELLOW,
      [0.425, 0.64, 0.36],
    )
    .add(new THREE.CylinderGeometry(0.026, 0.026, 0.009, 16), NAVY, [0.525, 0.71, 0.36], [HALF, 0, 0]);
  k.of(METAL).bar([-0.2, 0, 0.72], [-0.2, 0.36, 0.72], 0.007, STEEL);
  k.of(PAINT)
    .wheel(0.066, 0.01, YELLOW, [-0.2, 0.38, 0.72], 'z', 8)
    .wheel(0.055, 0.012, BLACK, [-0.2, 0.38, 0.72], 'z', 8)
    .wheel(0.05, 0.014, YELLOW, [-0.2, 0.38, 0.72], 'z', 8)
    .box(0.05, 0.024, 0.017, BLACK, [-0.2, 0.37, 0.72]);
  for (const [x, z, shirt, skin, hair, a] of [
    [-0.38, 0.66, RED, '#a8704a', BLACK, 0.3],
    [-0.48, 0.74, BLUE, '#e6b48c', '#6b3a1e', -0.2],
    [-0.58, 0.64, '#2f9e5b', '#7a4a2e', BLACK, 0.5],
    [0.02, 0.62, YELLOW, '#d49a6c', '#3b2417', -0.5],
  ] as const) {
    const c = new Kit();
    for (const s of [-1, 1])
      c.box(0.02, 0.055, 0.024, NAVY, [s * 0.013, 0, 0])
        .box(0.02, 0.012, 0.034, WHITE, [s * 0.013, 0, 0.005])
        .bar([s * 0.03, 0.105, 0], [s * 0.042, 0.06, 0.008], 0.0085, skin, 6);
    c.add(new THREE.CapsuleGeometry(0.0255, 0.036, 4, 10), shirt, [0, 0.085, 0]).box(
      0.042,
      0.056,
      0.024,
      ORANGE,
      [0, 0.062, -0.03],
    );
    c.ball(0.028, skin, [0, 0.148, 0]).add(
      new THREE.SphereGeometry(0.031, 12, 8, 0, 6.283, 0, 1.7),
      hair,
      [0, 0.151, -0.005],
      [-0.35, 0, 0],
    );
    for (const s of [-1, 1]) c.ball(0.0035, BLACK, [s * 0.01, 0.15, 0.0265]);
    k.join(c, [x, 0, z], a, 1.05);
  }
  // playground
  k.of(METAL);
  for (const x of [-0.72, -0.5])
    for (const s of [-1, 1]) k.bar([x, 0.2, 0.28], [x, 0, 0.28 + s * 0.07], 0.006, RED);
  k.bar([-0.73, 0.2, 0.28], [-0.49, 0.2, 0.28], 0.007, RED);
  for (const x of [-0.665, -0.555]) {
    for (const s of [-0.015, 0.015]) k.bar([x + s, 0.2, 0.28], [x + s, 0.06, 0.29], 0.002, INK, 3);
    k.of(PAINT).box(0.042, 0.007, 0.02, YELLOW, [x, 0.055, 0.29]).of(METAL);
  }
  return {
    group: model(
      k.mesh(),
      bushes(
        [
          [-0.68, 0.06, 0.06],
          [0.68, 0.02, 0.07],
          [0.22, 0.3, 0.035],
          [-0.22, 0.3, 0.035],
        ],
        LEAF,
        81,
      ),
    ),
  };
}

// ---------- contact ----------
function lighthouse(): Model {
  const k = new Kit();
  const r = rng(4);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283;
    k.of(CONCRETE).ball(
      0.06 + r() * 0.05,
      ['#8f897c', '#a59e8f', '#7d786d'][i % 3]!,
      [Math.cos(a) * (0.42 + r() * 0.09), 0, Math.sin(a) * (0.42 + r() * 0.09)],
      [1.15, 0.75, 1],
    );
  }
  k.of(CONCRETE)
    .tube(0.36, 0.4, 0.09, STONE, [0, 0, 0], 32)
    .tube(0.3, 0.3, 0.03, '#ece6d8', [0, 0.09, 0], 32);
  const at = (y: number) => 0.265 - y * 0.105 + 0.022 * Math.max(0, 0.3 - y);
  const profile = Array.from({ length: 31 }, (_, i): [number, number] => [at(i * 0.05), 0.1 + i * 0.05]);
  // spiral stripes need finer cloth than the tower itself
  const g = new THREE.LatheGeometry(
    profile.map(([a, b]) => new THREE.Vector2(a, b)),
    64,
  ).toNonIndexed();
  const p = g.getAttribute('position');
  const band = new Map<number, string>();
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    band.set(i / 3, Math.floor(y / 0.25 + 0.6) % 2 ? RED : '#fbf7ec');
  }
  let n = 0;
  k.of(PAINT).add(g, () => band.get(Math.floor(n++ / 3))!);
  // door with a stone frame, windows up the shaft
  k.of(CONCRETE)
    .box(0.13, 0.2, 0.04, STONE, [0, 0.1, 0.256])
    .of(WOOD)
    .box(0.085, 0.165, 0.05, '#2f5a6b', [0, 0.1, 0.256]);
  for (const y of [0.55, 0.88, 1.2]) k.pane(0.042, 0.065, [0, y, at(y - 0.1) + 0.002]);
  // gallery, railing, lantern
  k.of(CONCRETE)
    .tube(0.15, 0.115, 0.05, '#ece6d8', [0, 1.555, 0], 28)
    .of(METAL)
    .tube(0.205, 0.2, 0.022, INK, [0, 1.6, 0], 32);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    k.bar(
      [Math.cos(a) * 0.195, 1.62, Math.sin(a) * 0.195],
      [Math.cos(a) * 0.195, 1.7, Math.sin(a) * 0.195],
      0.004,
      INK,
      4,
    );
  }
  k.ring(0.195, 0.0055, INK, [0, 1.702, 0]).ring(0.195, 0.003, INK, [0, 1.66, 0]);
  k.of(LIGHT).tube(0.05, 0.05, 0.12, '#ffe9a8', [0, 1.65, 0], 16);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    k.of(PAINT).bar(
      [Math.cos(a) * 0.11, 1.62, Math.sin(a) * 0.11],
      [Math.cos(a) * 0.11, 1.8, Math.sin(a) * 0.11],
      0.005,
      WHITE,
      5,
    );
  }
  k.tube(0.112, 0.112, 0.03, WHITE, [0, 1.62, 0], 24)
    .of(METAL)
    .lathe(
      [
        [0.145, 1.8],
        [0.14, 1.83],
        [0.1, 1.885],
        [0.045, 1.925],
        [0.02, 1.96],
        [0.001, 1.965],
      ],
      RED,
      [0, 0, 0],
      28,
    )
    .ball(0.02, INK, [0, 1.975, 0])
    .bar([0, 1.98, 0], [0, 2.1, 0], 0.004, INK);
  k.house(0.32, 0.2, 0.38, '#f6f1e4', '#b0432e', [-0.55, 0, -0.1], 0.2);
  k.of(PAINT).fence(
    [
      [-0.78, 0.26],
      [-0.4, 0.34],
    ],
    '#fffaf0',
    0.055,
    0.05,
  );
  // stepping stones to the mailbox, flag up
  for (let i = 0; i < 4; i++)
    k.of(CONCRETE).tube(0.045, 0.045, 0.012, '#c9c2b3', [0.06 + i * 0.095, 0, 0.52 + (i % 2) * 0.03], 10);
  k.of(WOOD).box(0.03, 0.2, 0.03, PLANK, [0.44, 0, 0.44]).box(0.07, 0.014, 0.16, PLANK, [0.44, 0.195, 0.44]);
  k.of(PAINT)
    .box(0.092, 0.05, 0.18, BLUE, [0.44, 0.208, 0.44])
    .add(
      new THREE.CylinderGeometry(0.046, 0.046, 0.18, 18, 1, false, 0, Math.PI),
      BLUE,
      [0.44, 0.256, 0.44],
      [HALF, 0, HALF],
    );
  k.box(0.076, 0.045, 0.006, '#245a92', [0.44, 0.212, 0.53])
    .box(0.008, 0.01, 0.01, WHITE, [0.44, 0.255, 0.535])
    .box(0.008, 0.075, 0.012, RED, [0.49, 0.25, 0.42])
    .box(0.008, 0.026, 0.045, RED, [0.49, 0.31, 0.436]);
  // a letter sticking out
  k.add(new THREE.BoxGeometry(0.06, 0.004, 0.05), '#fffdf6', [0.44, 0.262, 0.545], [0.15, 0, 0]);
  // The beam: a flat wedge of light that fades out.
  const wedge = new THREE.BufferGeometry();
  wedge.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 3.4, 0, -0.5, 3.4, 0, 0.5], 3));
  wedge.setAttribute(
    'color',
    new THREE.Float32BufferAttribute([1, 0.93, 0.66, 0.75, 1, 0.93, 0.66, 0, 1, 0.93, 0.66, 0], 4),
  );
  const beam = new THREE.Mesh(
    wedge,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = 1.72;
  return {
    group: model(
      k.mesh(),
      beam,
      bushes(
        [
          [-0.85, 0.12, 0.06],
          [-0.3, -0.42, 0.07],
          [0.56, 0.2, 0.045],
        ],
        LEAF,
        91,
      ),
    ),
    tick: (t) => (beam.rotation.y = t * 0.5),
  };
}

/** The yellow school bus from the SBPO paper. Faces +z; wheels on y = 0. */
export function schoolBus() {
  const k = new Kit();
  const BUS = '#f9b417';
  // body: a rounded section pulled along its length
  const section = (w: number, h: number, round: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0)
      .lineTo(w, 0)
      .lineTo(w, h - round);
    s.absarc(w - round, h - round, round, 0, HALF, false);
    s.lineTo(-w + round, h);
    s.absarc(-w + round, h - round, round, HALF, Math.PI, false);
    return s;
  };
  const pull = (w: number, h: number, round: number, len: number, color: string, y: number, z: number) =>
    k.add(
      new THREE.ExtrudeGeometry(section(w, h, round), {
        depth: len,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
        curveSegments: 7,
      }),
      color,
      [0, y, z],
    );
  pull(0.112, 0.232, 0.055, 0.45, BUS, 0.052, -0.29);
  // white roof, a hair wider, from above the windows
  k.add(
    new THREE.ExtrudeGeometry(
      (() => {
        const s = new THREE.Shape();
        s.moveTo(-0.122, 0.226).lineTo(0.122, 0.226);
        s.absarc(0.064, 0.232, 0.06, 0, HALF, false);
        s.absarc(-0.064, 0.232, 0.06, HALF, Math.PI, false);
        return s;
      })(),
      { depth: 0.44, bevelEnabled: false, curveSegments: 8 },
    ),
    '#fbf8f0',
    [0, 0.002, -0.284],
  );
  // bonnet, sloping to the grille
  const nose = new THREE.ExtrudeGeometry(section(0.098, 0.115, 0.032), {
    depth: 0.135,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
    curveSegments: 6,
  });
  const p = nose.getAttribute('position');
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0.06) p.setY(i, p.getY(i) - Math.max(0, p.getZ(i)) * 0.22);
  nose.computeVertexNormals();
  k.add(nose, BUS, [0, 0.05, 0.17]);
  k.of(PAINT).box(0.12, 0.045, 0.012, BLACK, [0, 0.072, 0.309]);
  for (let i = 0; i < 4; i++)
    k.of(METAL).add(new THREE.BoxGeometry(0.112, 0.003, 0.004), '#cfd5d7', [0, 0.079 + i * 0.01, 0.3165]);
  for (const s of [-1, 1]) {
    k.of(METAL)
      .wheel(0.0185, 0.012, '#dfe4e5', [s * 0.08, 0.098, 0.31], 'z', 16)
      .of(LIGHT)
      .wheel(0.0145, 0.016, '#fff4cf', [s * 0.08, 0.098, 0.31], 'z', 16);
    k.of(PAINT).box(0.026, 0.01, 0.01, ORANGE, [s * 0.08, 0.066, 0.312]);
    // arched mudguards over the front wheels
    k.add(new THREE.TorusGeometry(0.062, 0.012, 7, 16, Math.PI), BUS, [s * 0.1, 0.055, 0.2], [0, HALF, 0]);
    // mirrors on their arms
    k.of(METAL)
      .rod(
        [
          [s * 0.1, 0.15, 0.27],
          [s * 0.128, 0.19, 0.29],
          [s * 0.138, 0.19, 0.28],
        ],
        0.003,
        BLACK,
        5,
        4,
      )
      .of(PAINT)
      .ball(0.0145, BLACK, [s * 0.14, 0.187, 0.278], [0.9, 1.3, 0.55]);
  }
  // bumpers
  k.of(PAINT)
    .box(0.232, 0.024, 0.018, BLACK, [0, 0.036, 0.322])
    .box(0.236, 0.024, 0.018, BLACK, [0, 0.036, -0.306]);
  // windscreen: two panes, the sign above, warning lights
  for (const s of [-1, 1])
    k.of(GLASS).add(k.block(0.088, 0.07, 0.01), '#1f3541', [s * 0.0475, 0.198, 0.1705]);
  k.of(PAINT)
    .box(0.13, 0.026, 0.01, BLACK, [0, 0.243, 0.166])
    .box(0.112, 0.012, 0.013, BUS, [0, 0.25, 0.166]);
  k.box(0.13, 0.026, 0.01, BLACK, [0, 0.236, -0.297]).box(0.112, 0.012, 0.013, BUS, [0, 0.243, -0.297]);
  for (const s of [-1, 1])
    for (const [z, y] of [
      [0.17, 0.257],
      [-0.3, 0.25],
    ] as const)
      k.of(LIGHT)
        .ball(0.0085, '#ff3b2f', [s * 0.077, y, z])
        .ball(0.0075, '#ffb02e', [s * 0.095, y - 0.007, z]);
  // rear: emergency door, two windows, tail lights
  k.of(PAINT)
    .box(0.074, 0.16, 0.008, BUS, [0, 0.066, -0.3])
    .of(GLASS)
    .box(0.05, 0.05, 0.012, '#1f3541', [0, 0.155, -0.3]);
  for (const s of [-1, 1])
    k.of(GLASS)
      .box(0.04, 0.05, 0.01, '#1f3541', [s * 0.072, 0.155, -0.298])
      .of(LIGHT)
      .box(0.024, 0.017, 0.01, '#e2281c', [s * 0.09, 0.088, -0.298]);
  for (const s of [-1, 1]) {
    // black window band with cream sashes, three rub rails
    k.of(PAINT).add(new THREE.BoxGeometry(0.006, 0.078, 0.414), BLACK, [s * 0.121, 0.194, -0.062]);
    for (let i = 0; i < 6; i++) {
      const z = -0.236 + i * 0.07;
      k.of(GLASS).add(new THREE.BoxGeometry(0.008, 0.062, 0.057), '#35586a', [s * 0.122, 0.194, z]);
      k.of(METAL).add(new THREE.BoxGeometry(0.0095, 0.004, 0.057), '#d9dedf', [s * 0.1225, 0.196, z]);
    }
    for (const y of [0.146, 0.112, 0.078])
      k.of(PAINT).add(new THREE.BoxGeometry(0.01, 0.0075, 0.45), BLACK, [s * 0.1205, y, -0.068]);
    // wheels: tyre, rim, hub; a dark arch behind
    for (const z of [-0.19, 0.2]) {
      if (z < 0)
        k.add(
          new THREE.CylinderGeometry(0.066, 0.066, 0.012, 22),
          '#14191c',
          [s * 0.1175, 0.058, z],
          [0, 0, HALF],
        );
      k.add(new THREE.TorusGeometry(0.036, 0.021, 10, 20), '#1d2225', [s * 0.108, 0.053, z], [0, HALF, 0]);
      k.of(METAL)
        .wheel(0.031, 0.04, '#e9e4d6', [s * 0.108, 0.053, z], 'x', 18)
        .of(PAINT)
        .wheel(0.011, 0.046, '#c2402b', [s * 0.108, 0.053, z], 'x', 10);
    }
  }
  // door on the kerb side, stop arm on the driver's
  k.of(PAINT).box(0.008, 0.18, 0.062, BLACK, [-0.122, 0.052, 0.128]);
  for (const z of [0.113, 0.143]) k.of(GLASS).box(0.011, 0.15, 0.024, '#35586a', [-0.122, 0.068, z]);
  k.of(PAINT)
    .wheel(0.026, 0.008, '#fff', [0.128, 0.128, 0.105], 'x', 8)
    .wheel(0.0225, 0.011, '#d8261c', [0.128, 0.128, 0.105], 'x', 8);
  k.of(METAL)
    .box(0.05, 0.012, 0.07, '#dfe4e5', [0, 0.296, -0.18])
    .box(0.05, 0.012, 0.07, '#dfe4e5', [0, 0.296, 0.02]);
  return k.mesh(true);
}

export const MODELS: Record<PlaceId, () => Model> = {
  nuclear,
  permits,
  ceia,
  advent,
  zyte,
  ita,
  uchicago,
  fiu,
  carino,
  school,
  lighthouse,
};
