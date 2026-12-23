// Scroll position to camera: each section of the page is one place on the island.
import type { Island, ShotId } from '../island/island';
import { $, REDUCED } from './dom';
import { throwPapers } from './fly';

const narrow = matchMedia('(max-width: 900px)');
const sections = [...document.querySelectorAll<HTMLElement>('[data-shot]')];
const shotOf = (s: HTMLElement) => s.dataset.shot as ShotId;
const map = $('#map');

// The two sheets showing under the current one, at the edge of the map, are the next two of the page.
const cards = sections.map((s) => s.style.getPropertyValue('--card').trim());
const edge = $('#edge');
let current = -1;
function stack(i: number) {
  if (i === current) return;
  current = i;
  edge.style.setProperty('--sheet-1', cards[i + 1] ?? '#1c677c');
  edge.style.setProperty('--sheet-2', cards[i + 2] ?? '#2f8294');
  edge.style.setProperty('--core', `color-mix(in srgb, ${cards[i]} 45%, #fffaf0)`);
}

let island: Island | null = null;
/** The bus has arrived somewhere: that place throws its papers. Not when the page is only rushing past. */
let delivering = false;
let at = -1;
let stay = 0;
function arrive(i: number) {
  if (!delivering || i === at) return;
  at = i;
  clearTimeout(stay);
  stay = window.setTimeout(() => {
    const stop = sections[i]!;
    const shot = shotOf(stop);
    throwPapers(
      stop,
      (n, el) => {
        if (island) return island.mouth(shot, n, el.dataset.from === 'sign');
        const r = map.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      },
      (n) => island?.pop(shot, n),
    );
  }, 110);
}

let tops: number[] = [];
function update() {
  // The line being read: the middle of the window, or of the part under the map on phones.
  const y = scrollY + innerHeight * (narrow.matches ? 0.74 : 0.55);
  // The camera stays put inside a section and travels while the border between two crosses that line.
  const reach = innerHeight * (narrow.matches ? 0.22 : 0.42);
  let i = 0;
  while (i < tops.length - 1 && y > tops[i + 1]! - reach) i++;
  const from = sections[Math.max(0, i - 1)]!;
  const to = sections[i]!;
  const k = i === 0 ? 1 : Math.min(1, (y - tops[i]! + reach) / (reach * 2));
  stack(k < 0.5 ? i - 1 : i);
  island?.view(shotOf(from), shotOf(to), REDUCED ? 1 : k ** 3 * (k * (k * 6 - 15) + 10));
  arrive(k > 0.55 ? i : i - 1);
}
function measure() {
  // Not the bounding boxes: during the deploy the sheets are still off screen.
  const main = $('#main').offsetTop;
  tops = sections.map((s) => main + s.offsetTop);
  // A collage taller than the window scrolls to its end before it stays put.
  for (const s of sections) {
    const c = s.querySelector<HTMLElement>('.collage')!;
    c.style.setProperty('--over', `${innerHeight - c.offsetHeight}px`);
  }
  update();
}
addEventListener('scroll', update, { passive: true });
// Loading a font moves everything below it.
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
measure();

export function attach(i: Island) {
  island = i;
  update();
}
/** The page is on screen: papers may fly from now on. */
export function deliver() {
  delivering = true;
  update();
}
