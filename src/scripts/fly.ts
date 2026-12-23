// The papers: when the bus reaches a stop, the place there throws its scraps of paper across the window, right to
// left, and they land glued on the sheet. Each one lands once and stays. Without JavaScript or with reduced
// motion they are simply there (global.css hides them only while this script has yet to throw them).
import { REDUCED } from './dom';

interface Point {
  x: number;
  y: number;
}
/** Where the `n`th paper of this stop comes out, in window pixels; read on every frame, as the camera moves. */
type Source = (n: number, el: HTMLElement) => Point;

const FLIGHT = 1300;
const GAP = 80;

interface Paper {
  el: HTMLElement;
  n: number;
  /** Centre of its place on the sheet, from the corner of the collage. */
  home: Point;
  tilt: number;
  t0: number;
  out: boolean;
}
interface Load {
  collage: HTMLElement;
  papers: Paper[];
  source: Source;
  thrown: (n: number) => void;
}
const air = new Set<Load>();
let raf = 0;

const land = (el: HTMLElement) => {
  el.classList.add('on');
  el.style.transform = '';
};

function pose(p: Paper, k: number, from: Point, corner: Point) {
  const to = { x: corner.x + p.home.x, y: corner.y + p.home.y };
  // Gathers speed, floats over, and comes down softly.
  const e = 1 - (1 - k ** 1.45) ** 3.2;
  const left = 1 - e;
  const side = p.n % 2 ? 1 : -1;
  // Up out of the place first, then over and down to the left.
  const top = {
    x: from.x + (to.x - from.x) * 0.3,
    y: Math.max(20, Math.min(from.y, to.y) - innerHeight * (0.2 + (p.n % 3) * 0.06)),
  };
  const x = left * left * from.x + 2 * left * e * top.x + e * e * to.x;
  const y = left * left * from.y + 2 * left * e * top.y + e * e * to.y;
  const scale = 0.04 + 0.96 * e ** 1.25 + 0.3 * Math.sin(Math.PI * e) * e;
  const flap = Math.sin(e * Math.PI * 2) * left;
  p.el.style.transform =
    `translate(${(x - to.x).toFixed(1)}px, ${(y - to.y).toFixed(1)}px) perspective(900px) ` +
    `rotateX(${(flap * 62).toFixed(1)}deg) rotateY(${(flap * side * 48).toFixed(1)}deg) ` +
    `rotate(${(p.tilt + side * 105 * left ** 1.5).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
}

function frame(t: number) {
  raf = 0;
  for (const load of air) {
    const box = load.collage.getBoundingClientRect();
    // Scrolled away meanwhile: nothing left to watch.
    const gone = box.bottom < innerHeight * 0.3 || box.top > innerHeight;
    for (const p of load.papers) {
      const k = (t - p.t0) / FLIGHT;
      if (k < 0 && !gone) continue;
      if (!p.out) {
        p.out = true;
        p.el.classList.add('on');
        if (!gone) load.thrown(p.n);
      }
      if (k >= 1 || gone) land(p.el);
      else pose(p, k, load.source(p.n, p.el), { x: box.left, y: box.top });
    }
    load.papers = load.papers.filter((p) => !gone && t - p.t0 < FLIGHT);
    if (load.papers.length) continue;
    air.delete(load);
    load.collage.classList.remove('flying');
  }
  if (air.size) raf = requestAnimationFrame(frame);
}

const done = new WeakSet<HTMLElement>();
/** Throws the papers of one stop, the first time it is called for it. */
export function throwPapers(stop: HTMLElement, source: Source, thrown: (n: number) => void) {
  if (REDUCED || done.has(stop)) return;
  done.add(stop);
  const collage = stop.querySelector<HTMLElement>('.collage')!;
  const t = performance.now();
  // offsetLeft/Top leave the tilt out, which the bounding box would not.
  const papers = [...collage.querySelectorAll<HTMLElement>('.piece:not(.on)')].map((el, n) => {
    let [x, y] = [el.offsetWidth / 2, el.offsetHeight / 2];
    for (let o: HTMLElement | null = el; o && o !== collage; o = o.offsetParent as HTMLElement | null) {
      x += o.offsetLeft;
      y += o.offsetTop;
    }
    const tilt = parseFloat(getComputedStyle(el).getPropertyValue('--tilt')) || 0;
    return { el, n, home: { x, y }, tilt, t0: t + n * GAP, out: false };
  });
  if (!papers.length) return;
  collage.classList.add('flying');
  air.add({ collage, papers, source, thrown });
  raf ||= requestAnimationFrame(frame);
}

// Tabbing to a link that has not landed yet puts it in its place.
document.querySelector('main')?.addEventListener('focusin', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.piece');
  if (el) el.classList.add('on');
});
