// The island: scene, light, camera and the parts terraform creates one by one.
import * as THREE from 'three';
import { broadleaf, conifer, leaves, palm, plant, rng, tint, tuft } from './foliage';
import { SEA_Y, dress, groundAt, sailBoat } from './clay';
import { CONCRETE, Kit, PAINT, setMatter } from './kit';
import { MODELS, schoolBus, type Model } from './models';
import { PLACES, type PlaceId } from './places';
import { SIGNS, paintSign } from './signs';
import { D, LOWEST, ROAD, STOP_T, T, W, levelAt, roadDistance } from './terrain';

/** What terraform can create or destroy. */
export type Part = 'terrain' | 'forest' | 'road' | 'bus' | PlaceId;

/** Where the camera looks for one section of the page, and where the bus is waiting. */
interface Shot {
  at: [x: number, y: number, z: number];
  /** Width of the world to fit in the frame. */
  span: number;
  /** Compass turn and height of the camera, in radians. */
  az: number;
  el: number;
  /** 0..1 along the road. */
  bus: number;
}
const place = (id: PlaceId) => PLACES.find((p) => p.id === id)!;
const shot = (id: PlaceId, span = 5, az = 0, el = 0.6, lift = 0.35): Shot => {
  const p = place(id);
  return {
    at: [p.at[0] * 0.7 + p.stop[0] * 0.3, p.level * T + lift, p.at[1] * 0.7 + p.stop[1] * 0.3],
    span,
    az,
    el,
    bus: STOP_T[id]!,
  };
};
export const SHOTS = {
  island: { at: [0.15, 0.4, -0.5], span: 21.5, az: 0, el: 0.72, bus: STOP_T.nuclear! * 0.55 },
  nuclear: shot('nuclear', 4.9, -0.32, 0.5, 0.65),
  permits: shot('permits', 4.8, 0.3, 0.56, 0.5),
  platform: { at: [0.3, 2.1, -4.3], span: 9.4, az: 0.05, el: 0.44, bus: STOP_T.permits! + 0.035 },
  ceia: shot('ceia', 5.2, 0.42, 0.46, 0.6),
  advent: { ...shot('advent', 5.1, -0.45, 0.5, 0.6), bus: STOP_T.advent! + 0.032 },
  zyte: shot('zyte', 4, 0.25, 0.68, 0.25),
  ita: shot('ita', 5.6, 0.2, 0.52, 0.6),
  uchicago: shot('uchicago', 4.4, 0.35, 0.68, 0.1),
  fiu: shot('fiu', 4.8, -0.35, 0.56, 0.2),
  carino: shot('carino', 4.6, 0.3, 0.5, 0.4),
  school: shot('school', 3.9, -0.3, 0.56, 0.25),
  lighthouse: shot('lighthouse', 6, -0.4, 0.4, 0.75),
} satisfies Record<string, Shot>;
export type ShotId = keyof typeof SHOTS;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const blend = (a: Shot, b: Shot, k: number): Shot => ({
  at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k), mix(a.at[2], b.at[2], k)],
  // Pull back a little halfway, so moving between places reads as travel.
  span: mix(a.span, b.span, k) + Math.sin(k * Math.PI) * Math.min(2.2, Math.abs(a.at[0] - b.at[0]) * 0.35),
  az: mix(a.az, b.az, k),
  el: mix(a.el, b.el, k),
  bus: mix(a.bus, b.bus, k),
});

const easeOut = (k: number) => 1 - (1 - k) ** 3;
const spring = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;

export function createIsland(host: HTMLElement, still: boolean) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 2, 160);

  // Late-afternoon light from the left.
  const base = dress(renderer, scene);
  const sun = new THREE.DirectionalLight('#ffeccb', 2.9);
  sun.position.set(-13, 12, 7);
  setMatter(base.noise);
  leaves(base.noise, base.time);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  scene.add(sun);

  // ---------- parts ----------
  const { land, sea, lake: water, road: strip } = base;
  scene.add(sea, land, water, strip);
  const stripLength = strip.geometry.index!.count;

  // The forest: one draw call, trees only where there is room.
  const spots: THREE.Matrix4[] = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16000 && spots.length < 900; i++) {
    const [x, z] = [(rnd() - 0.5) * 20, (rnd() - 0.5) * 16];
    const level = levelAt(x, z);
    if (level < 1 || level > 11 || roadDistance(x, z) < 0.42) continue;
    if (PLACES.some((p) => Math.hypot(p.at[0] - x, p.at[1] - z) < p.r + 0.25)) continue;
    // Keep the view of a waiting bus clear.
    if (PLACES.some((p) => Math.abs(p.stop[0] - x) < 0.7 && z > p.stop[1] && z - p.stop[1] < 1.15)) continue;
    if (
      Object.values(SIGNS).some((g) => Math.abs(g.at[0] - x) < 0.9 && z > g.at[1] - 0.5 && z < g.at[1] + 1.1)
    )
      continue;
    // Clumps rather than an even sprinkle, thinning out with height.
    if (Math.sin(x * 1.7 + 2) * Math.cos(z * 1.9) + rnd() * 0.9 < 0.25 + level * 0.045) continue;
    // Not on a slope.
    if (levelAt(x + 0.07, z) !== level || levelAt(x - 0.07, z) !== level || levelAt(x, z + 0.07) !== level)
      continue;
    const s = 0.8 + rnd() * 0.65;
    spots.push(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, groundAt(x, z) - 0.01, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 3),
        new THREE.Vector3(s, s * (0.9 + rnd() * 0.3), s),
      ),
    );
    rnd();
  }
  /** Many of one thing, in one draw call. `tones` vary the colour a little from one to the next. */
  const grove = (one: THREE.Mesh, at: THREE.Matrix4[], hues: THREE.Color[]) => {
    const f = new THREE.InstancedMesh(one.geometry, one.material, Math.max(1, at.length));
    at.forEach((m, n) => {
      f.setMatrixAt(n, m);
      f.setColorAt(n, hues[(n * 7) % hues.length]!);
    });
    f.castShadow = f.receiveShadow = true;
    f.userData.full = at.length;
    scene.add(f);
    return f;
  };
  const forests: THREE.Object3D[] = [];
  // Leafy trees below, pines on the high ground.
  const high = (m: THREE.Matrix4) => m.elements[13]! > 5.2 * T;
  const hues = ['#ffffff', '#fff0b8', '#d2ecc4', '#f6ffd8', '#e2dcb0', '#bfe0c8'].map(
    (c) => new THREE.Color(c),
  );
  const low = spots.filter((m) => !high(m));
  for (const n of [0, 1])
    forests.push(
      grove(
        plant(tint(broadleaf(3 + n * 11), '#5f9f3c')),
        low.filter((_, i) => i % 2 === n),
        hues,
      ),
    );
  forests.push(grove(plant(tint(conifer(), '#2f8058')), spots.filter(high), hues));
  for (const m of spots) base.map.splat(m.elements[12]!, m.elements[14]!, 0.24, 0.5);

  // Palms on the beach, grass in the meadows, rocks along the shore and under the cliffs.
  const more = rng(23);
  const free = (x: number, z: number, room: number) =>
    roadDistance(x, z) > 0.2 + room &&
    !PLACES.some((p) => Math.hypot(p.at[0] - x, p.at[1] - z) < p.r * 0.95 + room) &&
    !Object.values(SIGNS).some(
      (g) => Math.abs(g.at[0] - x) < 0.8 && z > g.at[1] - 0.2 - room && z < g.at[1] + 0.5 + room * 3,
    );
  const strew = (
    tries: number,
    most: number,
    size: [number, number],
    ok: (x: number, z: number, h: number) => boolean,
    sink = 0.01,
  ) => {
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < tries && out.length < most; i++) {
      const [x, z] = [(more() - 0.5) * W * 0.95, (more() - 0.5) * D * 0.95];
      const y = groundAt(x, z);
      if (!ok(x, z, y / T)) continue;
      const s = size[0] + more() * (size[1] - size[0]);
      out.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y - sink * s, z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), more() * 6.28),
          new THREE.Vector3(s, s * (0.85 + more() * 0.3), s),
        ),
      );
    }
    return out;
  };
  const warm = ['#ffffff', '#fff6d0', '#e8f2c8'].map((c) => new THREE.Color(c));
  const palms = strew(
    9000,
    46,
    [0.85, 1.35],
    (x, z, h) => h > 0 && h < 1 && free(x, z, 0.3) && Math.sin(x * 1.3) * Math.cos(z * 1.7 + 1) > 0,
  );
  for (const m of palms) base.map.splat(m.elements[12]!, m.elements[14]!, 0.16, 0.4);
  forests.push(grove(plant(tint(palm(8), '#86a848')), palms, warm));
  const grass = strew(
    26000,
    small ? 900 : 1900,
    [0.55, 1.15],
    (x, z, h) => h > 1.2 && h < 8.5 && free(x, z, 0.02) && Math.sin(x * 2.3 + 1) * Math.cos(z * 2.1) > -0.25,
  );
  const field = grove(plant(tint(tuft(2), '#93ab55')), grass, warm);
  field.castShadow = false;
  forests.push(field);
  const stone = new Kit().of(CONCRETE);
  for (const [r, x, z] of [
    [0.075, 0, 0],
    [0.045, 0.09, 0.045],
    [0.03, -0.07, 0.07],
  ] as const) {
    const g = new THREE.IcosahedronGeometry(r, 3).scale(1.2, 0.85, 1);
    stone.add(g, '#ffffff', [x, r * 0.2, z]);
  }
  const steep = (x: number, z: number) =>
    Math.abs(groundAt(x + 0.1, z) - groundAt(x - 0.1, z)) +
    Math.abs(groundAt(x, z + 0.1) - groundAt(x, z - 0.1));
  const rocks = strew(
    30000,
    150,
    [0.4, 1.35],
    (x, z, h) =>
      h > -1.1 &&
      free(x, z, 0.05) &&
      h < 8 &&
      (h < 0.4 ? more() < 0.12 : steep(x, z) > 0.12 && steep(x, z) < 0.3 && more() < 0.4),
    0.02,
  );
  forests.push(
    grove(
      stone.mesh(true),
      rocks,
      ['#a79d8b', '#8f8779', '#b9a88c', '#99806a'].map((c) => new THREE.Color(c)),
    ),
  );

  const flowers = new Kit();
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    flowers
      .of(PAINT)
      .ball(
        0.0125,
        '#ffffff',
        [Math.cos(a) * 0.045, 0.04 + (i % 2) * 0.014, Math.sin(a) * 0.045],
        [1, 0.7, 1],
      )
      .bar(
        [Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045],
        [Math.cos(a) * 0.045, 0.036, Math.sin(a) * 0.045],
        0.003,
        '#7f9a55',
        3,
      );
  }
  const beds = strew(
    9000,
    150,
    [0.7, 1.2],
    (x, z, h) => h > 1.4 && h < 6 && free(x, z, 0) && Math.sin(x * 3.1) * Math.sin(z * 2.7 + 2) > 0.35,
  );
  forests.push(
    grove(
      flowers.mesh(true),
      beds,
      ['#ffffff', '#ffd23f', '#f2789f', '#c79bf0'].map((c) => new THREE.Color(c)),
    ),
  );
  const sail = sailBoat();
  scene.add(sail);

  const bus = schoolBus();
  bus.rotation.order = 'YXZ';
  scene.add(bus);

  const models = new Map<PlaceId, Model>();
  for (const p of PLACES) {
    const m = MODELS[p.id]();
    m.group.position.set(p.at[0], p.level * T, p.at[1]);
    models.set(p.id, m);
    scene.add(m.group);
    m.group.children.forEach((c) => c instanceof THREE.Mesh && base.map.building(c, m.group.position));
  }
  // ---------- creating and destroying ----------
  /** 0 = not there, 1 = built. */
  const pose: Record<Part, (k: number) => void> = {
    terrain(k) {
      // It comes up out of the sea.
      land.visible = k > 0;
      land.position.y = -3.4 * (1 - easeOut(k));
      base.sunk.value = 4.6 * (1 - easeOut(k)) + 5 * Math.max(0, 1 - k * 4);
      water.visible = k > 0.97;
    },
    road: (k) => {
      strip.visible = k > 0;
      strip.geometry.setDrawRange(0, Math.floor((stripLength * easeOut(k)) / 6) * 6);
    },
    forest: (k) => {
      for (const f of forests) {
        f.visible = k > 0;
        (f as THREE.InstancedMesh).count = Math.max(1, Math.round((f.userData.full as number) * k));
      }
      sail.visible = k > 0.5;
    },
    bus: (k) => {
      bus.visible = k > 0;
      bus.scale.setScalar(Math.max(0.001, spring(k)));
    },
    ...(Object.fromEntries(
      PLACES.map((p) => [
        p.id,
        (k: number) => {
          const g = models.get(p.id)!.group;
          g.visible = k > 0;
          g.scale.set(mix(0.6, 1, easeOut(k)), Math.max(0.001, spring(k)), mix(0.6, 1, easeOut(k)));
        },
      ]),
    ) as Record<PlaceId, (k: number) => void>),
  };
  const parts = Object.keys(pose) as Part[];
  const built = new Map<Part, number>(parts.map((p) => [p, 0]));
  const moves = new Map<Part, { from: number; to: number; t0: number; ms: number }>();
  parts.forEach((p) => pose[p](0));

  function set(part: Part, to: 0 | 1, ms: number) {
    if (part === 'terrain') {
      const p = ROAD.getPointAt(SHOTS.island.bus);
      stranded = to ? null : { ...SHOTS.island, at: [p.x, (LOWEST - 1) * T, p.z], span: 5, el: 0.42 };
    }
    if (ms === 0 || still) {
      moves.delete(part);
      built.set(part, to);
      pose[part](to);
    } else moves.set(part, { from: built.get(part)!, to, t0: performance.now(), ms });
    wake();
  }

  // ---------- camera and bus ----------
  let goal: Shot = SHOTS.island;
  let now: Shot = { ...SHOTS.island, az: -0.6, el: 0.95, span: 27 };
  /** After `terraform destroy`: a closer look at the bus, afloat. */
  let stranded: Shot | null = null;
  /** Where the mouse is, and the calmer version of it the camera leans with. */
  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches && !still)
    addEventListener('pointermove', (e) => {
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
    });

  const look = new THREE.Vector3();
  function placeCamera(s: Shot) {
    const tan = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const dist = Math.max(s.span / camera.aspect, s.span * 0.66) / tan;
    const az = s.az + lean.x * 0.16;
    const el = s.el - lean.y * 0.07;
    look.set(...s.at);
    camera.position.set(
      look.x + Math.sin(az) * Math.cos(el) * dist,
      look.y + Math.sin(el) * dist,
      look.z + Math.cos(az) * Math.cos(el) * dist,
    );
    camera.lookAt(look);
  }
  let busY = 0;
  let nose = 0;
  function placeBus(t: number, dt: number) {
    const ease = (rate: number) => (dt === Infinity ? 1 : 1 - Math.exp(-dt * rate));
    const u = Math.min(0.999, Math.max(0.002, t));
    const p = ROAD.getPointAt(u);
    const d = ROAD.getTangentAt(u);
    const len = Math.hypot(d.x, d.z) || 1;
    const front = groundAt(p.x + (d.x / len) * 0.2, p.z + (d.z / len) * 0.2);
    const back = groundAt(p.x - (d.x / len) * 0.2, p.z - (d.z / len) * 0.2);
    // With the island gone the bus is left floating.
    const afloat = built.get('terrain')! < 0.4;
    const swell = still ? 0 : Math.sin(performance.now() / 700) * 0.03;
    const y = afloat ? SEA_Y - 0.06 + swell : Math.max(groundAt(p.x, p.z), (front + back) / 2) + 0.03;
    busY = mix(busY, y, ease(afloat ? 4 : 13));
    nose = mix(nose, afloat ? swell * 3 : Math.atan2(back - front, 0.4), ease(9));
    bus.position.set(p.x, busY, p.z);
    bus.rotation.set(nose, Math.atan2(d.x, d.z), 0);
  }

  // ---------- labels ----------
  const labels = PLACES.flatMap((p) => {
    const el = host.querySelector<HTMLElement>(`[data-label="${p.id}"]`);
    if (!el) return [];
    const height = {
      permits: 1.95,
      ceia: 1.95,
      advent: 2.0,
      zyte: 0.95,
      ita: 1.15,
      uchicago: 0.8,
      fiu: 0.95,
      carino: 1.25,
    }[p.id as string];
    return [{ el, part: p.id, at: new THREE.Vector3(p.at[0], p.level * T + (height ?? 2.25), p.at[1]) }];
  });
  const v = new THREE.Vector3();
  let size = { x: 0, y: 0, w: 1, h: 1 };
  function placeLabels(zoomedOut: number) {
    host.style.setProperty('--labels', zoomedOut.toFixed(2));
    host.classList.toggle('labels-off', zoomedOut < 0.3);
    if (zoomedOut < 0.02) return;
    for (const l of labels) {
      v.copy(l.at).project(camera);
      l.el.style.transform = `translate(${((v.x + 1) / 2) * size.w}px, ${((1 - v.y) / 2) * size.h}px)`;
      l.el.classList.toggle('up', (built.get(l.part) ?? 0) > 0.6);
    }
  }

  // ---------- papers: each place throws its own at the page (fly.ts) ----------
  /** Where on a place they come out, when it is not a moving part (Model.mouth). */
  const MOUTH: Partial<Record<PlaceId, [x: number, y: number, z: number][]>> = {
    nuclear: [
      [-0.55, 1.3, -0.35],
      [0.32, 1.3, -0.62],
    ],
    permits: [
      [-0.62, 0.7, -0.6],
      [0.72, 0.75, 0],
    ],
    ceia: [[0.4, 0.3, -0.35]],
    advent: [
      [0.2, 1.6, 0.18],
      [-0.22, 1.35, -0.4],
    ],
    uchicago: [[-0.22, 0.05, -0.32]],
    carino: [[0.86, 0.9, -0.35]],
    school: [[0, 0.5, -0.08]],
    lighthouse: [[0, 1.72, 0]],
  };
  const pops = new Map<PlaceId, number>();
  const hosts = PLACES.map((p) => p.id);
  const source = (from: ShotId, n: number): PlaceId =>
    from === 'island' ? hosts[(n * 4) % hosts.length]! : from === 'platform' ? 'permits' : from;
  const spot = new THREE.Vector3();
  /** Window position of the place the `n`th paper of a shot comes from; `sign` for the sign by the road. */
  function mouth(from: ShotId, n: number, sign: boolean) {
    const id = source(from, n);
    const m = models.get(id)!;
    const own = MOUTH[id];
    const s = sign && SIGNS[id];
    if (s) spot.set(s.at[0], groundAt(...s.at) + 0.45, s.at[1]);
    else if (m.mouth) m.mouth.getWorldPosition(spot);
    else m.group.localToWorld(spot.set(...(own?.[n % own.length] ?? ([0, 0.5, 0] as const))));
    spot.project(camera);
    return { x: size.x + ((spot.x + 1) / 2) * size.w, y: size.y + ((1 - spot.y) / 2) * size.h };
  }
  function popFrame(t: number) {
    for (const [id, t0] of pops) {
      const k = Math.min(1, Math.max(0, (t - t0) / 380));
      const s = Math.sin(k * Math.PI * 3) * (1 - k) * 0.13;
      if (!moves.has(id)) models.get(id)!.group.scale.set(1 + s * 0.45, 1 - s, 1 + s * 0.45);
      if (k >= 1) pops.delete(id);
    }
  }

  // ---------- loop ----------
  function resize() {
    size = { x: host.offsetLeft, y: host.offsetTop, w: host.clientWidth || 1, h: host.clientHeight || 1 };
    renderer.setSize(size.w, size.h);
    camera.aspect = size.w / size.h;
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(host);

  let running = false;
  // A computer that cannot keep up gets a slightly softer picture rather than a stuttering one.
  let slow = 0;
  let beat = 0;
  function pace(ms: number) {
    slow = mix(slow, ms > 21 && ms < 200 ? 1 : 0, 0.03);
    const now = renderer.getPixelRatio();
    if (slow < 0.35 || now <= 0.9) return;
    slow = 0;
    renderer.setPixelRatio(Math.max(0.9, now * 0.82));
    if (sun.shadow.mapSize.x > 2048) {
      sun.shadow.mapSize.setScalar(2048);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  }
  let raf = 0;
  let last = 0;
  function frame(t: number) {
    raf = 0;
    pace(t - last);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    for (const [part, m] of moves) {
      const k = Math.min(1, (t - m.t0) / m.ms);
      built.set(part, mix(m.from, m.to, Math.max(0, k)));
      pose[part](built.get(part)!);
      if (k >= 1) moves.delete(part);
    }
    popFrame(t);
    const target = stranded ?? goal;
    if (still) now = target;
    else glide(target, dt);
    const settle = 1 - Math.exp(-dt * 4);
    lean.x = mix(lean.x, pointer.x, settle);
    lean.y = mix(lean.y, pointer.y, settle);
    placeCamera(now);
    placeBus(now.bus, still ? Infinity : dt);
    if (!still) base.time.value = t / 1000;
    sail.position.set(5.2 + Math.sin(t / 21000) * 1.6, SEA_Y - 0.02 + Math.sin(t / 900) * 0.012, 7.4);
    sail.rotation.set(
      Math.sin(t / 1100) * 0.05 + 0.08,
      0.25 + Math.cos(t / 21000) * 0.15,
      Math.sin(t / 1500) * 0.03,
    );
    if (!still) for (const m of models.values()) if (m.group.visible) m.tick?.(t / 1000);
    const far = Math.min(1, Math.max(0, (now.span - 12) / 6));
    placeLabels(far);
    // From afar the labels name the places; up close the painted signs take over.
    for (const s of signs) {
      s.visible = far < 0.95;
      s.scale.setScalar(Math.max(0.01, 1 - far));
    }
    // Shadows move slowly: every other frame is enough, except while things are being built.
    renderer.shadowMap.needsUpdate = moves.size > 0 || still || ++beat % 2 === 0;
    renderer.render(scene, camera);
    if (running && !still) raf = requestAnimationFrame(frame);
  }
  /** Eases the view towards the goal like a weight on a damped spring: it picks up speed and brakes, never jerks. */
  const speed = new Array<number>(7).fill(0);
  function glide(to: Shot, dt: number) {
    const w = 2 / 0.3;
    const x = w * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const step = (a: number, b: number, n: number) => {
      const off = a - b;
      const push = (speed[n]! + w * off) * dt;
      speed[n] = (speed[n]! - w * push) * decay;
      return b + (off + push) * decay;
    };
    now = {
      at: [step(now.at[0], to.at[0], 0), step(now.at[1], to.at[1], 1), step(now.at[2], to.at[2], 2)],
      span: step(now.span, to.span, 3),
      az: step(now.az, to.az, 4),
      el: step(now.el, to.el, 5),
      bus: step(now.bus, to.bus, 6),
    };
  }
  function wake() {
    if (running && !raf) raf = requestAnimationFrame(frame);
  }
  const signs: THREE.Group[] = [];
  // Signs need the font and the logos, so they join their place a moment later.
  for (const p of PLACES) {
    const s = SIGNS[p.id];
    if (!s) continue;
    void paintSign(s, renderer.capabilities.getMaxAnisotropy())
      .then((g) => {
        const [x, z] = s.at;
        // Clear of the ground all along, also where it stands on the edge of a hill.
        const foot = Math.max(
          ...[-0.55, 0, 0.55].flatMap((dx) => [0, 0.2].map((dz) => groundAt(x + dx, z + dz))),
        );
        g.position.set(x - p.at[0], foot - p.level * T, z - p.at[1]);
        g.rotation.y = SHOTS[p.id].az * 0.9;
        models.get(p.id)!.group.add(g);
        signs.push(g);
        // To the graphics card now, on the launch screen, rather than on first sight.
        renderer.compile(g, camera, scene);
        g.traverse((o) => {
          const m = o instanceof THREE.Mesh && (o.material as THREE.MeshBasicMaterial);
          if (m && m.map) renderer.initTexture(m.map);
        });
        wake();
      })
      .catch((e: unknown) => console.warn(`No sign for ${s.name}`, e));
  }
  for (const m of models.values()) m.tick?.(3);

  // Shaders compile while the visitor is still on the launch screen, so the first part does not stutter.
  parts.forEach((p) => pose[p](1));
  resize();
  placeCamera(SHOTS.island);
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  parts.forEach((p) => pose[p](0));
  host.classList.add('live');

  return {
    parts,
    set,
    /** Look somewhere between two shots. */
    view(a: ShotId, b: ShotId, k: number) {
      goal = blend(SHOTS[a], SHOTS[b], k);
      wake();
    },
    mouth,
    /** The place squashes and springs back as it throws a paper. */
    pop(from: ShotId, n: number) {
      const id = source(from, n);
      if (built.get(id) === 1) pops.set(id, performance.now());
    },
    /** Jump to the current goal instead of gliding there. */
    snap() {
      now = goal;
      speed.fill(0);
      placeBus(now.bus, Infinity);
      wake();
    },
    run(on: boolean) {
      running = on;
      last = performance.now();
      wake();
    },
  };
}
export type Island = ReturnType<typeof createIsland>;
