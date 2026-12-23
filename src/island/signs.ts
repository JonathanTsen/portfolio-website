// The company signs by the road: a framed board on two posts with a lamp over each, painted with
// the logo and the name.
import * as THREE from 'three';
import { CONCRETE, Kit, LIGHT, METAL, PAINT, WOOD } from './kit';
import type { PlaceId } from './places';

const files = import.meta.glob<string>('../assets/companies/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

interface Sign {
  logo: string;
  name: string;
  /** Next to the place's model, in front of it as the camera sees it. */
  at: [x: number, z: number];
  /** For logos that come on their own dark ground. */
  dark?: boolean;
}
export const SIGNS: Partial<Record<PlaceId, Sign>> = {
  nuclear: { logo: 'labrynth', name: 'Labrynth', at: [-2.9, -3.45], dark: true },
  permits: { logo: 'labrynth', name: 'Labrynth', at: [3.2, -3.55], dark: true },
  ceia: { logo: 'ceia', name: 'CEIA', at: [6.7, -1.95] },
  advent: { logo: 'advent', name: 'Advent', at: [4.6, 1.3] },
  zyte: { logo: 'zyte', name: 'Zyte', at: [0.95, -0.05] },
  ita: { logo: 'ita', name: 'ITA', at: [-5.25, -0.32] },
  uchicago: { logo: 'uchicago', name: 'UChicago', at: [-6.75, 2.42] },
  fiu: { logo: 'fiu', name: 'FIU', at: [-5.0, 5.1] },
  carino: { logo: 'carino', name: 'Carino', at: [1.0, 3.42] },
};

const H = 0.43;
const PX = 256;

const image = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = fail;
    i.src = src;
  });

export async function paintSign(s: Sign, anisotropy: number) {
  const font = `800 128px 'National Park Variable', 'Trebuchet MS', sans-serif`;
  const [logo] = await Promise.all([
    image(files[`../assets/companies/${s.logo}.png`]!),
    document.fonts.load(font, s.name),
  ]);
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  c.font = font;
  const text = c.measureText(s.name).width;
  canvas.width = Math.ceil(26 + 204 + 22 + text + 44);
  canvas.height = PX;
  c.fillStyle = s.dark ? '#1c1c1c' : '#ffffff';
  c.fillRect(0, 0, canvas.width, PX);
  c.imageSmoothingQuality = 'high';
  c.drawImage(logo, 26, 26, 204, 204);
  c.font = font;
  c.textBaseline = 'middle';
  c.fillStyle = s.dark ? '#ffffff' : '#1d3038';
  c.fillText(s.name, 252, PX / 2 + 8);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const w = (canvas.width / PX) * H;
  const lift = 0.2;
  const mid = lift + H / 2;
  const k = new Kit();
  const [oak, dark] = ['#a06b3c', '#6d4526'];
  k.of(PAINT).box(w + 0.02, H + 0.02, 0.03, s.dark ? '#1c1c1c' : '#f4efe2', [0, lift - 0.01, -0.004]);
  // frame: rails and stiles, a cap board that keeps the rain off
  k.of(WOOD);
  for (const y of [lift - 0.036, lift + H]) k.box(w + 0.08, 0.036, 0.056, oak, [0, y, 0]);
  for (const x of [-1, 1]) k.box(0.036, H + 0.07, 0.056, oak, [x * (w / 2 + 0.018), lift - 0.036, 0]);
  k.box(w + 0.14, 0.018, 0.092, dark, [0, lift + H + 0.036, 0.004]);
  for (const side of [-1, 1]) {
    const x = side * w * 0.36;
    k.of(WOOD).tube(0.03, 0.034, lift + H * 0.8 + 0.4, dark, [x, -0.46, -0.05], 12);
    k.of(METAL);
    for (const y of [lift + 0.05, lift + H * 0.68]) k.box(0.09, 0.022, 0.012, '#5d666a', [x, y, -0.022]);
    k.rod(
      [
        [x, lift + H + 0.05, 0],
        [x, lift + H + 0.12, 0.03],
        [x, lift + H + 0.125, 0.1],
        [x, lift + H + 0.095, 0.125],
      ],
      0.0055,
      '#2a3238',
      10,
      6,
    );
    k.add(
      new THREE.ConeGeometry(0.034, 0.04, 16, 1, true),
      '#2a3238',
      [x, lift + H + 0.085, 0.128],
      [-0.25, 0, 0],
    );
    k.of(LIGHT).ball(0.014, '#ffe7ad', [x, lift + H + 0.074, 0.126]);
    // stones round the foot
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + side;
      k.of(CONCRETE).ball(
        0.026 + (i % 3) * 0.007,
        i % 2 ? '#a39b8b' : '#8b8577',
        [x + Math.cos(a) * 0.055, 0.004, -0.05 + Math.sin(a) * 0.05],
        [1.2, 0.8, 1],
      );
    }
  }
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, H),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  face.position.set(0, mid, 0.0125);
  const group = new THREE.Group();
  group.add(k.mesh(), face);
  return group;
}
