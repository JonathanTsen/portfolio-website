// The hand-cut line shared by every sheet of card on the page.
/** Offsets along a cut, `n` steps from 0 to 1. */
export function wave(seed: number, amp: number, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const d =
      Math.sin(t * 5.1 + seed) + Math.sin(t * 11.3 + seed * 2.7) * 0.45 + Math.sin(t * 2.2 + seed * 1.3);
    return { t, d: d * amp };
  });
}
