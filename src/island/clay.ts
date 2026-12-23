// Land, sea, road and light, all of plasticine, as if for stop motion. Surfaces are procedural: one small noise
// texture, no image downloads.
import * as THREE from 'three';
import { CLAY, Kit, METAL, PAINT, WOOD } from './kit';
import { D, LAKE, ROAD, T, W, heightAt } from './terrain';

const ROPE = '#22303a';
export const SEA_Y = -0.1;
/** Height of the ground in the scene. */
export const groundAt = (x: number, z: number) => (landAt(x, z) - 0.5) * T;
const step = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** The lake needs a bank all the way round. */
function landAt(x: number, z: number) {
  const h = heightAt(x, z);
  const d = Math.hypot((x - LAKE.x) * 0.85, z - LAKE.z);
  if (d > LAKE.r + 0.7) return h;
  const bank = step(LAKE.r - 0.02, LAKE.r + 0.16, d) * (1 - step(LAKE.r + 0.26, LAKE.r + 0.6, d));
  return h + (Math.max(h, 2.9) - h) * bank;
}

const glsl = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};
const mulberry = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Tileable cloud noise, a different one in each channel, coarse to fine. */
function noiseTexture() {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  [
    [4, 6],
    [8, 5],
    [32, 3],
    [16, 1],
  ].forEach(([start, octaves], ch) => {
    const out = new Float32Array(N * N);
    let amp = 1;
    let sum = 0;
    for (let o = 0; o < octaves!; o++) {
      const P = start! << o;
      const rnd = mulberry(ch * 97 + o * 13 + 5);
      const grid = Float32Array.from({ length: P * P }, rnd);
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const [gx, gy] = [(x / N) * P, (y / N) * P];
          const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
          const [u, v] = [gx - ix, gy - iy].map((f) => f * f * (3 - 2 * f)) as [number, number];
          const at = (a: number, b: number) => grid[((iy + b) % P) * P + ((ix + a) % P)]!;
          out[y * N + x]! +=
            amp * ((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v);
        }
      }
      sum += amp;
      amp *= 0.55;
    }
    out.forEach(
      (v, i) => (data[i * 4 + ch] = Math.min(255, Math.max(0, ((v / sum - 0.5) * 1.25 + 0.5) * 255))),
    );
  });
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Light from all around, for reflections and shade: a gradient sky with a bright patch where the sun is. */
function skyLight(renderer: THREE.WebGLRenderer, top: string, horizon: string, ground: string, glow: string) {
  const g = new THREE.SphereGeometry(10, 32, 24);
  const p = g.getAttribute('position');
  const [a, b, c, s] = [top, horizon, ground, glow].map((h) => new THREE.Color(h)) as [
    THREE.Color,
    THREE.Color,
    THREE.Color,
    THREE.Color,
  ];
  const sun = new THREE.Vector3(-13, 15, 7).normalize();
  const v = new THREE.Vector3();
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = v.y > 0 ? b.clone().lerp(a, Math.min(1, v.y * 1.5)) : b.clone().lerp(c, Math.min(1, -v.y * 4));
    k.lerp(s, Math.max(0, v.dot(sun)) ** 24);
    col.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  return env;
}

// ---------- shade and lamplight on the ground ----------
const MX = 460;
const MZ = 368;
/** How open the ground is to the sky: darker in hollows, under trees and at the foot of buildings. */
class GroundMap {
  data = new Uint8Array(MX * MZ * 4).fill(255);
  texture = new THREE.DataTexture(this.data, MX, MZ, THREE.RGBAFormat);
  constructor() {
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    // Hollows and the foot of slopes are darker.
    for (let j = 0; j < MZ; j++) {
      for (let i = 0; i < MX; i++) {
        const [x, z] = [((i + 0.5) / MX - 0.5) * W, ((j + 0.5) / MZ - 0.5) * D];
        const h = heightAt(x, z);
        let up = 0;
        for (let a = 0; a < 8; a++) {
          const [cx, cz] = [Math.cos(a * 0.785), Math.sin(a * 0.785)];
          up += Math.max(0, heightAt(x + cx * 0.28, z + cz * 0.28) - h) / 0.28;
          up += Math.max(0, heightAt(x + cx * 0.75, z + cz * 0.75) - h) / 0.75;
        }
        this.data[(j * MX + i) * 4] = 255 * Math.max(0.35, 1 - (up / 16) * 0.13);
      }
    }
  }
  splat(x: number, z: number, r: number, strength: number) {
    const [cx, cz] = [(x / W + 0.5) * MX, (z / D + 0.5) * MZ];
    const pr = (r / W) * MX;
    for (let j = Math.max(0, Math.floor(cz - pr)); j <= Math.min(MZ - 1, cz + pr); j++) {
      for (let i = Math.max(0, Math.floor(cx - pr)); i <= Math.min(MX - 1, cx + pr); i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / pr;
        if (d >= 1) continue;
        const k = strength * (1 - d) ** 2 * (1 + 2 * d);
        const at = (j * MX + i) * 4;
        this.data[at] = Math.min(this.data[at]!, 255 * (1 - k));
      }
    }
    this.texture.needsUpdate = true;
  }
  /** The foot of a building shades the ground around it. */
  building(mesh: THREE.Mesh, at: THREE.Vector3) {
    const p = mesh.geometry.getAttribute('position');
    const seen = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i) + at.x, p.getZ(i) + at.z];
      const cell = Math.round(x * 14) * 1000 + Math.round(z * 14);
      if (p.getY(i) < 0.1 && !seen.has(cell)) {
        seen.add(cell);
        this.splat(x, z, 0.2, 0.5);
      }
    }
  }
}

// ---------- land ----------
/** Colour by height; `edge` is how soft the borders are. */
const bands = (edge: number, [sand, low, mid, high, top]: [string, string, string, string, string]) => `
        vec3 c = mix(${glsl(sand)}, ${glsl(low)}, smoothstep(${1.2 - edge}, ${1.2 + edge}, h));
        c = mix(c, ${glsl(mid)}, smoothstep(${5.2 - edge}, ${5.2 + edge}, h));
        c = mix(c, ${glsl(high)}, smoothstep(${8.2 - edge}, ${8.2 + edge}, h));
        float peak = smoothstep(${14.6 - edge}, ${14.6 + edge}, h);
        c = mix(c, ${glsl(top)}, peak);`;
const MODELLED = `
        ${bands(0.1, ['#efd79b', '#6fa544', '#a4b84d', '#c96a3c', '#fdfaf2'])}
        c *= 0.86 + 0.28 * nA.r;
        float cliff = smoothstep(0.2, 0.34, steep) * (1.0 - peak);
        // coils of plasticine pressed on top of each other
        float coil = vP.y * 5.6 + (nA.r - 0.5) * 1.6;
        float n0 = floor(coil), u0 = fract(coil) - 0.5;
        vec3 tone = mix(${glsl('#d9b27a')}, ${glsl('#b4552f')}, smoothstep(4.0, 9.0, h)) * (0.84 + 0.4 * texture2D(uNoise, vec2(n0 * 0.171, 0.4)).b);
        c = mix(c, tone * (0.66 + 0.34 * smoothstep(0.5, 0.3, abs(u0))), cliff);
        vec2 e = vec2(0.006, 0.0);
        vec2 q = vP.xz + vec2(vP.y * 0.7);
        float c0 = clay(q * 0.8);
        gBump.xz = (vec2(clay((q + e.xy) * 0.8), clay((q + e.yx) * 0.8)) - c0) / 0.006 * 1.25;
        gBump.y = -u0 * cliff * 1.5;`;
function landMesh(noise: THREE.Texture, map: GroundMap) {
  const [nx, nz] = [330, 264];
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
  const idx: number[] = [];
  const hs = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const [x, z] = [(i / nx - 0.5) * W * 0.985, (j / nz - 0.5) * D * 0.985];
      const n = j * (nx + 1) + i;
      hs[n] = landAt(x, z);
      pos.set([x, (hs[n]! - 0.5) * T, z], n * 3);
    }
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const [b, c, d] = [a + 1, a + nx + 1, a + nx + 2];
      // Nothing where the sea hides it.
      if (Math.max(hs[a]!, hs[b]!, hs[c]!, hs[d]!) < -1) continue;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.uniforms.uMap = { value: map.texture };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vP; varying vec3 vUp;
        uniform sampler2D uNoise; uniform sampler2D uMap;
        vec3 gBump = vec3(0.0); vec4 gMap;
        ${CLAY}`,
      )
      .replace(
        '#include <color_fragment>',
        `
        vec4 nA = texture2D(uNoise, vP.xz * 0.085);
        vec4 nB = texture2D(uNoise, vP.xz * 0.42 + nA.rg * 0.12);
        gMap = texture2D(uMap, vP.xz / vec2(${W.toFixed(2)}, ${D.toFixed(2)}) + 0.5);
        float h = vP.y / ${T.toFixed(3)} + 0.5 + (nB.r - 0.5) * 2.4;
        float steep = 1.0 - normalize(vUp).y + (nB.g - 0.5) * 0.16;
        ${MODELLED}
        c *= mix(0.72, 1.0, gMap.r);
        diffuseColor.rgb = c;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{
          vec3 n = normalize(vUp);
          n = normalize(n - (gBump - dot(gBump, n) * n));
          normal = normalize((viewMatrix * vec4(n, 0.0)).xyz);
        }`,
      );
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// ---------- sea ----------
const ROLLED_SEA = `
        c *= 0.86 + 0.28 * texture2D(uNoise, vP * vec2(0.05, 0.16)).r;
        // only once the island is up: on the way, the whole flat base passes this depth at once and would flash white
        float rope = smoothstep(0.34, 0.26, under + (a1 - 0.5) * 0.12) * smoothstep(0.45, 0.0, uSunk);
        c = mix(c, vec3(0.93, 0.95, 0.9), rope);`;
function seaMesh(noise: THREE.Texture, time: { value: number }, sunk: { value: number }) {
  const N = 256;
  const depth = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = heightAt(((i + 0.5) / N - 0.5) * W, ((j + 0.5) / N - 0.5) * D);
      depth[(j * N + i) * 4] = Math.min(255, Math.max(0, ((h + 6) / 8) * 255));
    }
  const tex = new THREE.DataTexture(depth, N, N, THREE.RGBAFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, transparent: true, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNoise: { value: noise }, uDepth: { value: tex }, uTime: time, uSunk: sunk });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = vec2(position.x, -position.y);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vP; uniform sampler2D uNoise, uDepth; uniform float uTime, uSunk; vec2 gWave;\nfloat wave(vec2 p) {\n  float a = texture2D(uNoise, p * 0.16 + vec2(uTime * 0.008, uTime * 0.005)).g;\n  float b = texture2D(uNoise, p * 0.31 - vec2(uTime * 0.011, -uTime * 0.007)).r;\n  float c = texture2D(uNoise, p * 0.4 + vec2(-uTime * 0.017, uTime * 0.013)).b;\n  return (a + b) * 0.15 + c * 0.035;\n}' +
          CLAY,
      )
      .replace(
        '#include <color_fragment>',
        `
        vec2 q = vP / vec2(${W.toFixed(2)}, ${D.toFixed(2)}) + 0.5;
        float a1 = texture2D(uNoise, vP * 0.16 + vec2(uTime * 0.008, uTime * 0.005)).g;
        float a2 = texture2D(uNoise, vP * 0.31 - vec2(uTime * 0.011, -uTime * 0.007)).r;
        float fine = texture2D(uNoise, vP * 0.55 + vec2(-uTime * 0.02, uTime * 0.016)).b;
        float w0 = wave(vP);
        gWave = (vec2(wave(vP + vec2(0.05, 0.0)), wave(vP + vec2(0.0, 0.05))) - w0) / 0.05;
        // rolled out by hand: long soft ridges, thumbed over
        vec2 s0 = vec2(vP.x * 0.6 + a1 * 1.6, vP.y * 5.2 + sin(vP.x * 0.9 + uTime * 0.25) * 1.6 + a1 * 5.0);
        gWave = vec2(cos(s0.y) * 0.1 * cos(vP.x * 0.9 + uTime * 0.25), cos(s0.y) * 0.17);
        float c0 = clay(vP);
        gWave += vec2(clay(vP + vec2(0.005, 0.0)) - c0, clay(vP + vec2(0.0, 0.005)) - c0) / 0.005 * 0.8;
        float h = texture2D(uDepth, clamp(q, 0.0, 1.0)).r * 8.0 - 6.0 + (a2 - 0.5) * 0.5 - uSunk;
        float under = max(0.0, -h);
        vec3 c = mix(${glsl('#6cc9c0')}, ${glsl('#2796ab')}, smoothstep(0.0, 1.7, under));
        c = mix(c, ${glsl('#1a7890')}, smoothstep(1.4, 4.6, under));
        ${ROLLED_SEA}
        diffuseColor.rgb = c;
        // far out it is the plain colour of the page
        diffuseColor.a = 1.0 - smoothstep(0.86, 1.32, length(vP / vec2(14.5, 12.0)));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `normal = normalize((viewMatrix * vec4(normalize(vec3(-gWave.x, 1.0, -gWave.y)), 0.0)).xyz);`,
      );
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = SEA_Y;
  // Under everything else that is see-through: steam, light.
  mesh.renderOrder = -2;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- road ----------
function roadMesh() {
  const N = 1100;
  const half = 0.135;
  const across = [-1, -0.82, 0, 0.82, 1];
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const pts = ROAD.getSpacedPoints(N);
  const len = ROAD.getLength();
  for (let i = 0; i <= N; i++) {
    const p = pts[i]!;
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(N, i + 1)]!];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const [nx, nz] = [-(b.z - a.z) / l, (b.x - a.x) / l];
    const y = Math.max(...[-1, 0, 1].map((k) => groundAt(p.x + nx * half * k, p.z + nz * half * k))) + 0.018;
    for (const k of across) {
      pos.push(p.x + nx * half * k, y, p.z + nz * half * k);
      uv.push(k, (i / N) * len);
    }
    if (i < N)
      for (let c = 0; c < 4; c++) {
        const o = i * 5 + c;
        idx.push(o, o + 5, o + 1, o + 1, o + 5, o + 6);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#55585f', roughness: 0.55, side: THREE.DoubleSide });
  m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `float side = abs(vUv.x);
        float w = fwidth(vUv.x) + 0.01;
        float edge = smoothstep(0.76 - w, 0.76, side) * smoothstep(0.86 + w, 0.86, side);
        float dash = smoothstep(0.075 + w, 0.075, side) * step(0.5, fract(vUv.y * 2.6));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl('#e9e4d4')}, edge * 0.75);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl('#f2b92e')}, dash * 0.95);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl('#b59a6b')}, smoothstep(0.88, 1.0, side) * 0.7);`,
    );
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- out at sea ----------
/** A small sailing boat, bow towards +x. */
export function sailBoat() {
  const k = new Kit();
  const g = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setXYZ(i, x * 0.34, y * 0.1 + Math.max(0, x) ** 2 * 0.03, z * 0.105 * (x > 0 ? 1 - x * x * 0.4 : 1));
  }
  g.computeVertexNormals();
  k.of(PAINT).add(g, (_, y) => (y < -0.035 ? '#b8402a' : '#fbf8ef'), [0, 0.09, 0]);
  k.of(WOOD).add(new THREE.CylinderGeometry(1, 1, 0.012, 24).scale(0.31, 1, 0.09), '#b08457', [0, 0.088, 0]);
  k.box(0.13, 0.05, 0.09, '#c79a63', [0.02, 0.09, 0]);
  k.of(METAL)
    .bar([0.05, 0.08, 0], [0.05, 0.78, 0], 0.007, '#e4e8e8', 8)
    .bar([0.05, 0.19, 0], [-0.27, 0.18, 0.03], 0.006, '#e4e8e8');
  k.bar([0.05, 0.78, 0], [0.35, 0.12, 0], 0.0025, ROPE, 4).bar(
    [0.05, 0.78, 0],
    [-0.33, 0.1, 0],
    0.0025,
    ROPE,
    4,
  );
  // sails with the wind in them
  const sail = (a: number[], b: number[], c: number[], belly: number, color: string) => {
    const N = 10;
    const pos: number[] = [];
    const at = (i: number, j: number) => {
      const [u, v] = [i / N, j / N];
      const w = 1 - u - v;
      const swell =
        belly * Math.sin(Math.PI * Math.min(1, (u + w * 0.6) * 1.1)) * (1 - v) * (w * 3.2 * (u + v) + 0.1);
      return [0, 1, 2].map((n) => a[n]! * w + b[n]! * u + c[n]! * v + (n === 2 ? swell : 0));
    };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N - i; j++) {
        pos.push(...at(i, j), ...at(i + 1, j), ...at(i, j + 1));
        if (i + j < N - 1) pos.push(...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j + 1));
      }
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    s.computeVertexNormals();
    k.of(PAINT).add(s, color);
  };
  sail([0.045, 0.2, 0], [-0.27, 0.2, 0.03], [0.045, 0.76, 0], 0.09, '#fffdf4');
  sail([0.33, 0.14, 0], [0.09, 0.19, 0.05], [0.055, 0.72, 0], 0.07, '#f7b51c');
  return k.mesh(true);
}

// ---------- everything the scene needs ----------
export function dress(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const noise = noiseTexture();
  const time = { value: 0 };
  // How far the island still is below the surface: the shallows and the surf come up with it.
  const sunk = { value: 0 };
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  scene.environment = skyLight(renderer, '#cfd8e6', '#f1e9dc', '#8d7f6c', '#ffffff');
  scene.environmentIntensity = 0.62;

  const map = new GroundMap();
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(LAKE.r + 0.14, 56).scale(1.17, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#2f8f9c', roughness: 0.12, transparent: true, opacity: 0.82 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.renderOrder = -1;
  lake.position.set(LAKE.x, 2 * T - 0.02, LAKE.z);
  lake.receiveShadow = true;

  return {
    noise,
    time,
    sunk,
    map,
    land: landMesh(noise, map),
    sea: seaMesh(noise, time, sunk),
    road: roadMesh(),
    lake,
  };
}
