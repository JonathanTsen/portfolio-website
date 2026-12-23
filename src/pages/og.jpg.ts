import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import sharp from 'sharp';
import { PROFILE } from '../data/resume';

// Built to /og.jpg (1200×630): the link preview for LinkedIn, WhatsApp, Slack and X. The island on its sea, and the
// same paper signs as the first section of the page.
// satori turns the tree below into an SVG (text as paths, so no system fonts), resvg rasterizes it and
// sharp encodes a JPEG: a PNG would be over what WhatsApp reliably previews.

const W = 1200;
const H = 630;
const C = { sea: '#1f7288', paper: '#fffdf6', ink: '#1d3038', bus: '#ffc52e', sky: '#cfe6ea' };

const require = createRequire(import.meta.url);
const font = (weight: 700 | 800) =>
  readFile(require.resolve(`@fontsource/national-park/files/national-park-latin-${weight}-normal.woff`));

type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; children?: Child | Child[]; [k: string]: unknown } };
type Child = Node | string;

const h = (
  type: string,
  style: Style,
  children?: Child | Child[],
  extra: Record<string, unknown> = {},
): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children, ...extra },
});

/** A strip of paper glued on a little crooked. */
const strip = (text: string, size: number, bg: string, turn: number, style: Style = {}) =>
  h(
    'div',
    {
      alignSelf: 'flex-start',
      padding: `${size * 0.22}px ${size * 0.42}px ${size * 0.26}px`,
      background: bg,
      color: C.ink,
      fontSize: size,
      fontWeight: 800,
      lineHeight: 1.08,
      letterSpacing: -size * 0.015,
      boxShadow: '0 6px 14px rgba(6,36,48,0.35)',
      transform: `rotate(${turn}deg)`,
      ...style,
    },
    text,
  );

function tree(island: string): Node {
  return h('div', { width: W, height: H, position: 'relative', backgroundColor: C.sea }, [
    h('img', { position: 'absolute', left: 430, top: -18, width: 830, height: 664 }, undefined, {
      src: island,
      width: 830,
      height: 664,
    }),
    h(
      'div',
      {
        position: 'absolute',
        left: 56,
        top: 0,
        height: H,
        width: 480,
        flexDirection: 'column',
        justifyContent: 'center',
      },
      [
        strip(PROFILE.name, 58, C.bus, -1.6, { whiteSpace: 'nowrap' }),
        strip('I take AI prototypes to real users.', 40, C.paper, 0.9, { width: 392, marginTop: 6 }),
        strip(PROFILE.title, 28, C.sky, -0.8, { marginTop: 16, fontWeight: 700, letterSpacing: 0 }),
      ],
    ),
  ]);
}

export async function GET() {
  const [bold, black, island] = await Promise.all([
    font(700),
    font(800),
    // Builds run from the project root; import.meta.url points into the bundle, not src/.
    sharp(resolve('src/assets/island.webp')).resize(1245).png().toBuffer(),
  ]);

  const svg = await satori(tree(`data:image/png;base64,${island.toString('base64')}`) as never, {
    width: W,
    height: H,
    fonts: [
      { name: 'National Park', data: bold, weight: 700, style: 'normal' },
      { name: 'National Park', data: black, weight: 800, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();

  const jpeg = await sharp(png).jpeg({ quality: 85, mozjpeg: true }).toBuffer();

  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg' } });
}
