// Small DOM helpers shared by the interactive pieces.

export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = REDUCED ? 0.12 : 1;

/** Waits `ms`, scaled down when the visitor prefers reduced motion. */
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms * SPEED));

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector(sel) as T;

const parser = new DOMParser();
export const parse = (html: string) => parser.parseFromString(`<body>${html}</body>`, 'text/html').body;

/** Markup helper. Only static strings from this codebase and esc()-escaped user input reach it. */
export const setHTML = (node: Element, html: string) => node.replaceChildren(...parse(html).childNodes);

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ESC[c] ?? c);

/** Copies `text` and flashes "Copied!" on the button's <span>; falls back to `fallbackHref`. */
export function wireCopy(btn: HTMLElement | null, text: string, fallbackHref: string) {
  if (!btn) return;
  const label = $('span', btn);
  const idle = label.textContent;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      btn.classList.add('copied');
      label.textContent = 'Copied!';
      setTimeout(() => {
        btn.classList.remove('copied');
        label.textContent = idle;
      }, 1800);
    } catch {
      location.href = fallbackHref;
    }
  });
}
