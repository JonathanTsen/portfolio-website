// What the models are made of: a kit of coloured parts with a material each (brick, glass, sheet metal, ...), merged
// into one mesh per place. All of it is plasticine, drawn by the shader, so there is nothing to download.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PAINT = 0;
export const GLASS = 1;
export const METAL = 2;
export const BRICK = 3;
export const WOOD = 4;
export const RIBBED = 5;
export const CONCRETE = 6;
export const TILES = 7;
export const LIGHT = 8;

let paint: THREE.Material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** Plasticine: dents, and here and there a fingerprint. */
export const CLAY = `
float clay(vec2 p) {
  float dents = texture2D(uNoise, p * 0.55).r * 0.055 + texture2D(uNoise, p * 1.7).g * 0.012;
  vec2 cell = floor(p * 2.6), f = fract(p * 2.6) - 0.5;
  vec4 r = texture2D(uNoise, cell * 0.137 + 0.31);
  vec2 o = f - (r.rg - 0.5) * 0.5;
  o = mat2(0.8, 0.6, -0.6, 0.8) * o * vec2(1.0, 0.72);
  float print = sin(length(o + vec2(0.0, 0.1)) * 92.0 + r.b * 6.0) * smoothstep(0.24, 0.1, length(o)) * step(0.52, r.b);
  return dents + print * 0.0011;
}`;

const SURFACE = `
  vec3 nL = normalize(vNL);
  vec3 tU = abs(nL.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), nL));
  vec3 tV = cross(nL, tU);
  vec2 q = vec2(dot(vPL, tU), dot(vPL, tV));
  float kind = floor(vSkin.x + 0.5);
  float mixed = texture2D(uNoise, q * vec2(0.5, 1.3) + nL.xz * 0.37).r;
  diffuseColor.rgb *= 0.9 + 0.2 * mixed;
  float c0 = clay(q);
  vec2 tilt = vec2(clay(q + vec2(0.004, 0.0)) - c0, clay(q + vec2(0.0, 0.004)) - c0) / 0.004;
  float rough = kind == 1.0 ? 0.22 : 0.5;`;

/** Sets the material of everything built from now on. */
export function setMatter(noise: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 skin; varying vec2 vSkin; varying vec3 vPL, vNL;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSkin = skin; vPL = position; vNL = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vSkin; varying vec3 vPL, vNL;
        uniform sampler2D uNoise; uniform mat3 normalMatrix;
        ${CLAY}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SURFACE}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.0;')
      .replace(
        '#include <normal_fragment_maps>',
        'normal = normalize(normal - normalMatrix * (tU * tilt.x + tV * tilt.y) * faceDirection);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `if (kind == 8.0) totalEmissiveRadiance += diffuseColor.rgb * 0.9;
        totalEmissiveRadiance += diffuseColor.rgb * 0.07;`,
      );
  };
  paint = m;
}

export type At = [x: number, y: number, z: number];
const V = (a: At) => new THREE.Vector3(...a);

/** Collects parts and merges them. Unless noted, positions are the centre of the base, y up. */
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  private kind = PAINT;
  /** Parts from here on are made of this. */
  of(kind: number) {
    this.kind = kind;
    return this;
  }
  add(
    g: THREE.BufferGeometry,
    color: string | ((x: number, y: number, z: number) => string),
    at: At = [0, 0, 0],
    turn: At = [0, 0, 0],
  ) {
    const geo = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(geo.attributes))
      if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
    const p = geo.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color(typeof color === 'string' ? color : '#fff');
    for (let i = 0; i < p.count; i++) {
      if (typeof color !== 'string') c.set(color(p.getX(i), p.getY(i), p.getZ(i)));
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const skin = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) skin.set([this.kind, 1], i * 2);
    geo.setAttribute('skin', new THREE.BufferAttribute(skin, 2));
    geo.applyMatrix4(
      new THREE.Matrix4().compose(
        V(at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    this.parts.push(geo);
    return this;
  }
  /** A box with round edges, never thinner than plasticine can be. */
  block(w: number, h: number, d: number) {
    const [a, b, c] = [Math.max(w, 0.022), Math.max(h, 0.022), Math.max(d, 0.022)];
    const least = Math.min(a, b, c);
    return new RoundedBoxGeometry(a, b, c, least < 0.05 ? 1 : 3, Math.min(0.05, least * 0.42));
  }
  box(w: number, h: number, d: number, color: string, [x, y, z]: At = [0, 0, 0], ry = 0) {
    return this.add(this.block(w, h, d), color, [x, y + h / 2, z], [0, ry, 0]);
  }
  tube(top: number, bottom: number, h: number, color: string, [x, y, z]: At = [0, 0, 0], sides = 20) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), color, [x, y + h / 2, z]);
  }
  /** Lying cylinder: a wheel (axis x) or, turned, anything else. */
  wheel(r: number, w: number, color: string, at: At, axis: 'x' | 'z' = 'x', sides = 20) {
    return this.add(
      new THREE.CylinderGeometry(r, r, w, sides),
      color,
      at,
      axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0],
    );
  }
  ball(r: number, color: string, at: At, squash: At = [1, 1, 1]) {
    return this.add(new THREE.SphereGeometry(r, 16, 12).scale(...squash), color, at);
  }
  dome(r: number, color: string, at: At, squash = 1) {
    return this.add(
      new THREE.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1),
      color,
      at,
    );
  }
  cone(r: number, h: number, color: string, [x, y, z]: At, sides = 20) {
    return this.add(new THREE.ConeGeometry(r, h, sides), color, [x, y + h / 2, z]);
  }
  ring(r: number, thick: number, color: string, at: At, flat = true) {
    return this.add(
      new THREE.TorusGeometry(r, thick, 6, 36),
      color,
      at,
      flat ? [Math.PI / 2, 0, 0] : [0, 0, 0],
    );
  }
  lathe(
    profile: [r: number, y: number][],
    color: string | ((x: number, y: number) => string),
    at: At,
    sides = 40,
  ) {
    return this.add(
      new THREE.LatheGeometry(
        profile.map(([r, y]) => new THREE.Vector2(r, y)),
        sides,
      ),
      color,
      at,
    );
  }
  /** A thin bar between two points. */
  bar(a: At, b: At, r: number, color: string, sides = 5) {
    const thick = Math.max(0.011, r * 1.35);
    const [p, q] = [V(a), V(b)];
    const g = new THREE.CylinderGeometry(thick, thick, p.distanceTo(q), sides);
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()),
    );
    return this.add(g, color, p.add(q).multiplyScalar(0.5).toArray() as At, [turn.x, turn.y, turn.z]);
  }
  /** A bent rod through these points; `r` can thin out towards the end. */
  rod(points: At[], r: number | [from: number, to: number], color: string, bits = 10, sides = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map(V));
    const [from, to] = typeof r === 'number' ? [r, r] : r;
    const g = new THREE.TubeGeometry(curve, bits, 1, sides);
    const p = g.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i <= bits; i++) {
      const c = curve.getPointAt(i / bits);
      const own = (from + ((to - from) * i) / bits) * 1.35;
      for (let s = 0; s <= sides; s++) {
        const n = i * (sides + 1) + s;
        v.fromBufferAttribute(p, n).sub(c).multiplyScalar(own).add(c);
        p.setXYZ(n, v.x, v.y, v.z);
      }
    }
    return this.add(g, color);
  }
  /** A flat outline given a thickness, standing up (facing z) before turning. */
  cut(points: [x: number, y: number][], depth: number, color: string, at: At, turn: At = [0, 0, 0]) {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const soft = Math.min(0.02, depth * 0.3);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: depth - soft * 2,
      bevelEnabled: true,
      bevelSize: soft,
      bevelThickness: soft,
      bevelSegments: 2,
    });
    return this.add(g.translate(0, 0, soft - depth / 2), color, at, turn);
  }
  /** A pitched roof with eaves: two slopes with a thickness, and the gable walls under them. Ridge along z. */
  roof(w: number, h: number, d: number, color: string, wall: string, [x, y, z]: At, ry = 0) {
    const was = this.kind;
    const half = w / 2;
    const over = 0.035;
    const slope = Math.atan2(h, half);
    const len = Math.hypot(half, h) + over;
    const thick = 0.024;
    this.of(PAINT).cut(
      [
        [-half, 0],
        [half, 0],
        [0, h],
      ],
      d,
      wall,
      [x, y, z],
      [0, ry, 0],
    );
    this.of(was);
    for (const side of [-1, 1]) {
      const g = this.block(len, thick, d + over * 2);
      // Out along the slope from the ridge, then turned with the house.
      g.translate(side * (len / 2 - 0.004), thick / 2, 0)
        .rotateZ(-side * slope)
        .translate(0, h, 0)
        .rotateY(ry);
      this.add(g, color, [x, y, z]);
    }
    this.bar(
      [x - Math.sin(ry) * -(d / 2 + over), y + h + 0.022, z + Math.cos(ry) * (d / 2 + over)],
      [x - Math.sin(ry) * (d / 2 + over), y + h + 0.022, z - Math.cos(ry) * (d / 2 + over)],
      0.011,
      color,
    );
    return this;
  }
  /** One window: frame, glass and sill, on a wall that faces `ry` (0 = the viewer). `at` is its centre. */
  pane(w: number, h: number, at: At, ry = 0, frame = '#f7f3ea', glass = '#31505f') {
    const was = this.kind;
    const out = (o: number, y = 0): At => [at[0] + Math.sin(ry) * o, at[1] + y, at[2] + Math.cos(ry) * o];
    this.of(PAINT).add(new THREE.BoxGeometry(w + 0.022, h + 0.022, 0.014), frame, out(0.004), [0, ry, 0]);
    this.of(GLASS).add(new THREE.BoxGeometry(w, h, 0.008), glass, out(0.009), [0, ry, 0]);
    this.of(PAINT).add(new THREE.BoxGeometry(0.007, h, 0.006), frame, out(0.014), [0, ry, 0]);
    this.add(new THREE.BoxGeometry(w, 0.007, 0.006), frame, out(0.014), [0, ry, 0]);
    this.add(new THREE.BoxGeometry(w + 0.036, 0.012, 0.03), frame, out(0.014, -h / 2 - 0.014), [0, ry, 0]);
    return this.of(was);
  }
  /** A tower with real relief: glass inside, floors and piers standing proud of it. */
  tower(
    w: number,
    d: number,
    h: number,
    cols: number,
    rows: number,
    wall: string,
    glass: string,
    [x, y, z]: At,
    { kind = PAINT, sill = 0.42, pier = 0.4 } = {},
  ) {
    this.of(GLASS).add(new THREE.BoxGeometry(w - 0.022, h - 0.01, d - 0.022), glass, [x, y + h / 2, z]);
    this.of(kind);
    const floor = h / rows;
    for (let r = 0; r <= rows; r++) {
      const tall = r === rows ? floor * sill * 0.8 : floor * sill;
      this.add(new THREE.BoxGeometry(w, tall, d), wall, [
        x,
        y + r * floor + (r === rows ? -tall / 2 : tall / 2),
        z,
      ]);
    }
    for (const [len, off, along] of [
      [w, d / 2, true],
      [d, w / 2, false],
    ] as const) {
      const bay = len / cols;
      for (let c = 0; c <= cols; c++) {
        const edge = c === 0 || c === cols;
        const wide = bay * pier * (edge ? 0.7 : 1);
        const u = -len / 2 + c * bay + (c === 0 ? wide / 2 : c === cols ? -wide / 2 : 0);
        for (const s of [-1, 1]) {
          const g = along ? new THREE.BoxGeometry(wide, h, 0.016) : new THREE.BoxGeometry(0.016, h, wide);
          this.add(
            g,
            wall,
            along ? [x + u, y + h / 2, z + s * (off - 0.004)] : [x + s * (off - 0.004), y + h / 2, z + u],
          );
        }
      }
    }
    // parapet
    for (const s of [-1, 1]) {
      this.box(w + 0.014, 0.035, 0.022, wall, [x, y + h - 0.004, z + (s * (d - 0.01)) / 2]);
      this.box(0.022, 0.035, d + 0.014, wall, [x + (s * (w - 0.01)) / 2, y + h - 0.004, z]);
    }
    return this.of(PAINT);
  }
  house(w: number, h: number, d: number, wall: string, roof: string, [x, y, z]: At, ry = 0) {
    const to = (u: number, v: number, o: number): At => [
      x + Math.cos(ry) * u + Math.sin(ry) * o,
      y + v,
      z - Math.sin(ry) * u + Math.cos(ry) * o,
    ];
    this.of(CONCRETE).box(w + 0.02, 0.022, d + 0.02, '#b9b2a4', [x, y, z], ry);
    this.of(WOOD).box(w, h, d, wall, [x, y, z], ry);
    this.of(TILES).roof(w, w * 0.42, d, roof, wall, [x, y + h, z], ry);
    // door with a step and a small canopy, two windows, a chimney
    this.of(PAINT).add(new THREE.BoxGeometry(0.075, 0.125, 0.014), '#f7f3ea', to(0, 0.07, d / 2), [0, ry, 0]);
    this.of(WOOD).add(new THREE.BoxGeometry(0.056, 0.112, 0.014), '#7a3f26', to(0, 0.066, d / 2 + 0.006), [
      0,
      ry,
      0,
    ]);
    this.of(PAINT).add(this.block(0.11, 0.014, 0.05), roof, to(0, 0.146, d / 2 + 0.022), [0, ry, 0]);
    this.of(CONCRETE).add(this.block(0.09, 0.018, 0.05), '#cbc4b6', to(0, 0.009, d / 2 + 0.03), [0, ry, 0]);
    for (const s of [-1, 1]) {
      this.pane(0.05, 0.065, to(s * w * 0.33, h * 0.56, d / 2), ry);
      this.pane(0.065, 0.065, to(w / 2, h * 0.56, s * d * 0.22), ry + Math.PI / 2);
      this.pane(0.065, 0.065, to(-w / 2, h * 0.56, s * d * 0.22), ry - Math.PI / 2);
    }
    this.of(BRICK).add(this.block(0.046, 0.13, 0.046), '#a4533b', to(w * 0.26, h + w * 0.3, -d * 0.24), [
      0,
      ry,
      0,
    ]);
    return this.of(PAINT);
  }
  /** Posts and two rails along these points. */
  fence(points: [x: number, z: number][], color: string, h = 0.09, gap = 0.13) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [[ax, az], [bx, bz]] = [points[i]!, points[i + 1]!];
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / gap));
      for (let s = 0; s <= n; s++)
        this.box(0.014, h, 0.014, color, [ax + ((bx - ax) * s) / n, 0, az + ((bz - az) * s) / n]);
      for (const y of [h * 0.45, h * 0.85]) this.bar([ax, y, az], [bx, y, bz], 0.005, color, 4);
    }
    return this;
  }
  /** A little car, nose towards +z before turning. */
  car(color: string, [x, y, z]: At, ry = 0, s = 1) {
    const c = new Kit();
    c.box(0.075, 0.032, 0.17, color, [0, 0.016, 0]);
    c.add(c.block(0.066, 0.034, 0.09), color, [0, 0.063, -0.008]);
    c.of(GLASS)
      .add(new THREE.BoxGeometry(0.07, 0.021, 0.074), '#24343d', [0, 0.062, -0.008])
      .add(new THREE.BoxGeometry(0.056, 0.022, 0.095), '#24343d', [0, 0.061, -0.008]);
    c.of(PAINT);
    for (const u of [-1, 1])
      for (const v of [-0.052, 0.052])
        c.wheel(0.018, 0.016, '#1c2226', [u * 0.034, 0.018, v], 'x', 12).wheel(
          0.009,
          0.018,
          '#c9ced1',
          [u * 0.034, 0.018, v],
          'x',
          8,
        );
    for (const u of [-0.026, 0.026])
      c.add(new THREE.BoxGeometry(0.014, 0.01, 0.004), '#fff6d8', [u, 0.036, 0.086]).add(
        new THREE.BoxGeometry(0.014, 0.01, 0.004),
        '#d8261c',
        [u, 0.036, -0.086],
      );
    return this.join(c, [x, y, z], ry, s);
  }
  /** Adds everything of another kit, turned and scaled. */
  join(k: Kit, at: At, ry = 0, s = 1) {
    const m = new THREE.Matrix4().compose(
      V(at),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry),
      new THREE.Vector3(s, s, s),
    );
    for (const g of k.parts) this.parts.push(g.applyMatrix4(m));
    return this;
  }
  /** `aloft`: something that flies, floats or turns, without a dusty foot. */
  mesh(aloft = false) {
    const g = mergeGeometries(this.parts);
    if (aloft) {
      const s = g.getAttribute('skin');
      for (let i = 0; i < s.count; i++) s.setY(i, 0);
    }
    const m = new THREE.Mesh(g, paint);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
