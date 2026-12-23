// Everything that grows, in soft lumps of plasticine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLAY, type At } from './kit';

const rng = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- material ----------
let green: THREE.Material | null = null;
export function leaves(noise: THREE.Texture, time: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vPL;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPL = position;
        #ifdef USE_INSTANCING
          vec2 root = instanceMatrix[3].xz;
          vPL += instanceMatrix[3].xyz;
        #else
          vec2 root = vec2(0.0);
        #endif
        // a breeze
        float gust = sin(uTime * 1.1 + root.x * 0.7 + root.y * 0.5) * 0.5 + sin(uTime * 2.3 + root.x * 2.1 + position.x * 5.0) * 0.25;
        transformed.x += gust * max(0.0, position.y - 0.06) * 0.035;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vPL; uniform sampler2D uNoise; uniform mat3 normalMatrix;\n${CLAY}`,
      )
      // Leaves take the light of the whole crown, whichever way each one faces.
      .replace(
        '#include <normal_fragment_begin>',
        `float faceDirection = 1.0; vec3 normal = normalize(vNormal);
        vec2 q = vec2(vPL.x + vPL.z * 0.7, vPL.y);
               float c0 = clay(q);
               normal = normalize(normal - normalMatrix * vec3(clay(q + vec2(0.004, 0.0)) - c0, clay(q + vec2(0.0, 0.004)) - c0, 0.0) / 0.004);
        vec3 nonPerturbedNormal = normal;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.1, 0.12, 0.04);',
      );
  };
  green = m;
  return m;
}

// ---------- shapes ----------
/** Paints a geometry one colour (or a grey ramp, dark below). */
function solid(
  g: THREE.BufferGeometry,
  colour: string | [y0: number, y1: number, dark: number, light: number],
) {
  const geo = g.index ? g.toNonIndexed() : g;
  const p = geo.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  const c = typeof colour === 'string' ? new THREE.Color(colour) : null;
  for (let i = 0; i < p.count; i++) {
    if (c) col.set([c.r, c.g, c.b], i * 3);
    else {
      const [y0, y1, dark, light] = colour as [number, number, number, number];
      const k = dark + (light - dark) * Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)));
      col.set([k, k, k], i * 3);
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.deleteAttribute('uv');
  return geo;
}
/** Leaves: quads with their own corner positions, normals and shade. */
class Cards {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  quad(corners: THREE.Vector3[], normals: THREE.Vector3[], shades: number[]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...corners[i]!.toArray());
      this.nor.push(...normals[i]!.toArray());
      this.col.push(shades[i]!, shades[i]!, shades[i]!);
    }
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}
function lump([x, y, z, r, squash]: Blob, seed: number, detail = 3) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(r);
    n.setXYZ(i, v.x, v.y, v.z);
    const bumps =
      Math.abs(
        Math.sin(v.x * 4.3 + seed) * Math.sin(v.y * 4.1 + seed * 2) * Math.sin(v.z * 4.7 + seed * 3),
      ) ** 0.6;
    v.multiplyScalar(r * (0.9 + bumps * 0.26));
    p.setXYZ(i, v.x + x, v.y * squash + y, v.z + z);
  }
  return g;
}
type Blob = [x: number, y: number, z: number, r: number, squash: number];
/** The leafy mass around these blobs. */
export function crown(blobs: Blob[], seed: number) {
  const y0 = Math.min(...blobs.map((b) => b[1] - b[3] * b[4]));
  const y1 = Math.max(...blobs.map((b) => b[1] + b[3] * b[4]));
  return mergeGeometries(blobs.map((b, i) => solid(lump(b, seed + i * 3), [y0, y1, 0.62, 1.08])));
}
/** Trunk and boughs, tapering. */
function wood(points: At[], from: number, to: number, colour: string, bits = 5) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, bits, 1, 5);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i <= bits; i++) {
    const c = curve.getPointAt(i / bits);
    const r = (from + ((to - from) * i) / bits) * 1.35;
    for (let s = 0; s <= 5; s++) {
      const n = i * 6 + s;
      v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(n, v.x, v.y, v.z);
    }
  }
  return solid(g, colour);
}

export function broadleaf(seed: number) {
  const r = rng(seed);
  const lean = (r() - 0.5) * 0.04;
  const blobs: Blob[] = [[lean, 0.31, 0, 0.1, 0.92]];
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r();
    const d = 0.075 + r() * 0.035;
    blobs.push([lean + Math.cos(a) * d, 0.2 + r() * 0.075, Math.sin(a) * d, 0.066 + r() * 0.026, 0.86]);
  }
  return mergeGeometries([
    wood(
      [
        [0, -0.03, 0],
        [lean * 0.4, 0.1, 0.004],
        [lean, 0.25, 0],
      ],
      0.017,
      0.007,
      '#5a4433',
      4,
    ),
    wood(
      [
        [0, 0.09, 0],
        [0.04, 0.16, 0.02],
        [0.075, 0.2, 0.035],
      ],
      0.008,
      0.003,
      '#5a4433',
      3,
    ),
    wood(
      [
        [0, 0.1, 0],
        [-0.04, 0.16, -0.01],
        [-0.075, 0.21, -0.02],
      ],
      0.008,
      0.003,
      '#5a4433',
      3,
    ),
    crown(blobs, seed),
  ]);
}

export function conifer() {
  const trunk = wood(
    [
      [0, -0.03, 0],
      [0, 0.2, 0],
      [0, 0.46, 0],
    ],
    0.014,
    0.003,
    '#4c382a',
    2,
  );
  const tiers = [0, 1, 2, 3].map((i) => {
    const [rad, h] = [0.135 - i * 0.028, 0.17 - i * 0.012];
    const g = new THREE.LatheGeometry(
      [
        [0.001, -0.02],
        [rad * 0.7, -0.018],
        [rad, 0.005],
        [rad * 0.9, 0.03],
        [rad * 0.35, h * 0.72],
        [0.001, h],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      16,
    );
    return solid(g.translate(0, 0.07 + i * 0.09, 0), [0.03 + i * 0.09, 0.24 + i * 0.09, 0.66, 1.08]);
  });
  return mergeGeometries([trunk, ...tiers]);
}

export function palm(seed: number) {
  const r = rng(seed);
  const lean = 0.1 + r() * 0.08;
  const top = new THREE.Vector3(lean, 0.42, 0);
  const cards = new Cards();
  const extra: THREE.BufferGeometry[] = [];
  const N = 10;
  for (let b = 0; b < N; b++) {
    const a = (b / N) * 6.283 + r() * 0.3;
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-out.z, 0, out.x);
    const len = 0.2 + r() * 0.05;
    const lift = b % 2 ? 0.055 : 0.02;
    const spine = (u: number) =>
      top
        .clone()
        .addScaledVector(out, len * u * (1 - u * 0.14))
        .add(new THREE.Vector3(0, lift * Math.sin(u * 2.4) * 1.6 - u * u * 0.15, 0));
    const wide = (u: number) => 0.034 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) + 0.003;
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(out, 0.4).normalize();
    for (let i = 0; i < 4; i++) {
      const [u, v] = [i / 4, (i + 1) / 4];
      const at = (k: number, s: number) =>
        spine(k)
          .addScaledVector(side, s * wide(k))
          .add(new THREE.Vector3(0, -Math.abs(s) * 0.014, 0));
      const sh = 0.72 + r() * 0.2;
      cards.quad(
        [at(u, -1), at(v, -1), at(v, 1), at(u, 1)],
        [up, up, up, up],
        [sh, sh, sh, sh].map((q, n) => q * (n % 3 ? 1 + v * 0.3 : 1 + u * 0.3)),
      );
    }
  }
  const fronds = cards.done();
  for (let i = 0; i < 3; i++)
    extra.push(
      solid(
        new THREE.SphereGeometry(0.017, 7, 6).translate(
          top.x + Math.cos(i * 2.1) * 0.02,
          top.y - 0.014,
          Math.sin(i * 2.1) * 0.02,
        ),
        '#6b4a2c',
      ),
    );
  return mergeGeometries([
    wood(
      [
        [0, -0.03, 0],
        [lean * 0.25, 0.14, 0],
        [lean * 0.62, 0.29, 0],
        [lean, 0.42, 0],
      ],
      0.019,
      0.01,
      '#a08560',
      9,
    ),
    fronds,
    ...extra,
  ]);
}

export function tuft(seed: number) {
  const r = rng(seed);
  const blades = Array.from({ length: 5 }, (_, i) => {
    const a = i * 1.26;
    return solid(
      new THREE.ConeGeometry(0.008, 0.06 + r() * 0.03, 4)
        .translate(0, 0.03, 0)
        .rotateZ(-Math.cos(a) * 0.5)
        .rotateX(Math.sin(a) * 0.5)
        .translate(Math.cos(a) * 0.01, 0, Math.sin(a) * 0.01),
      [0, 0.08, 0.8, 1.15],
    );
  });
  return mergeGeometries(blades);
}

/** A mangrove: stilt roots arching into the mud, a bent trunk and a wide flat crown. Two geometries: wood, leaves. */
export function mangrove([x, z, s]: [number, number, number], seed: number) {
  const r = rng(seed);
  const BARK = '#6b4a35';
  const parts: THREE.BufferGeometry[] = [];
  const fork: At = [x + (r() - 0.5) * 0.05, 0.26 * s, z + (r() - 0.5) * 0.05];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + r() * 0.5;
    const d = (0.13 + r() * 0.13) * s;
    const h = (0.13 + r() * 0.12) * s;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    parts.push(
      wood(
        [
          [fork[0], h + 0.02, fork[2]],
          [x + cx * d * 0.5, h * 0.93, z + cz * d * 0.5],
          [x + cx * d * 0.88, h * 0.45, z + cz * d * 0.88],
          [x + cx * d, -0.05, z + cz * d],
        ],
        0.0125 * s,
        0.006 * s,
        BARK,
        7,
      ),
    );
  }
  parts.push(
    wood(
      [
        [x, 0.08 * s, z],
        [fork[0], 0.2 * s, fork[2]],
        [fork[0], 0.36 * s, fork[2]],
      ],
      0.028 * s,
      0.02 * s,
      BARK,
      4,
    ),
  );
  const blobs: Blob[] = [[fork[0], 0.56 * s, fork[2], 0.15 * s, 0.62]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + r() * 0.6;
    const d = (0.17 + r() * 0.05) * s;
    const y = (0.45 + r() * 0.08) * s;
    const end: At = [fork[0] + Math.cos(a) * d, y, fork[2] + Math.sin(a) * d];
    parts.push(
      wood(
        [
          [fork[0], 0.3 * s, fork[2]],
          [fork[0] + Math.cos(a) * d * 0.5, 0.38 * s, fork[2] + Math.sin(a) * d * 0.5],
          end,
        ],
        0.014 * s,
        0.005 * s,
        BARK,
        4,
      ),
    );
    blobs.push([end[0], y + 0.015, end[2], (0.1 + r() * 0.03) * s, 0.66]);
  }
  parts.push(crown(blobs, seed));
  return mergeGeometries(parts);
}
/** The colour of a merged geometry's leaves (greys), leaving the wood alone. */
export function tint(g: THREE.BufferGeometry, colour: string) {
  const c = new THREE.Color(colour);
  const a = g.getAttribute('color');
  for (let i = 0; i < a.count; i++) {
    const [r, gr, b] = [a.getX(i), a.getY(i), a.getZ(i)];
    if (r === gr && gr === b) a.setXYZ(i, r * c.r, r * c.g, r * c.b);
  }
  return g;
}
export function plant(g: THREE.BufferGeometry) {
  const m = new THREE.Mesh(
    g,
    green ?? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
export { rng };
