// Where everything stands on the island. x runs left to right, z towards the viewer; `level` is how high
// the ground is, in steps (T in terrain.ts). The order is the road's: downhill, from today back to the first job.
export type PlaceId =
  | 'nuclear'
  | 'permits'
  | 'ceia'
  | 'advent'
  | 'zyte'
  | 'ita'
  | 'uchicago'
  | 'fiu'
  | 'carino'
  | 'school'
  | 'lighthouse';

interface Place {
  id: PlaceId;
  /** Centre of the flat ground the model stands on. */
  at: [x: number, z: number];
  level: number;
  /** Radius of that flat ground. */
  r: number;
  /** The bus stop next to it. */
  stop: [x: number, z: number];
  /** Shown over the island; also the link to its section. */
  label?: string;
}

export const PLACES: Place[] = [
  { id: 'nuclear', at: [-1.9, -4.5], level: 13, r: 1.3, stop: [-1.3, -3.15] },
  { id: 'permits', at: [2.1, -4.5], level: 11, r: 1.45, stop: [2.0, -3.0], label: 'Labrynth' },
  { id: 'ceia', at: [6.5, -3.0], level: 8, r: 1.25, stop: [5.5, -1.75], label: 'CEIA' },
  { id: 'advent', at: [3.5, 0.55], level: 6, r: 1.1, stop: [3.0, -0.85], label: 'Advent' },
  { id: 'zyte', at: [-0.4, -0.75], level: 6, r: 1.05, stop: [-0.3, 0.45], label: 'Zyte' },
  { id: 'ita', at: [-4.7, -1.5], level: 5, r: 1.5, stop: [-3.7, -0.1], label: 'ITA' },
  { id: 'uchicago', at: [-7.0, 1.1], level: 3, r: 1.35, stop: [-5.5, 1.5], label: 'UChicago' },
  { id: 'fiu', at: [-5.6, 4.7], level: 0, r: 1.0, stop: [-4.1, 3.4], label: 'FIU' },
  { id: 'carino', at: [-0.7, 2.7], level: 2, r: 1.2, stop: [-0.6, 4.0], label: 'Carino' },
  { id: 'school', at: [2.5, 2.75], level: 2, r: 0.85, stop: [2.4, 4.0] },
  { id: 'lighthouse', at: [6.6, 4.2], level: 2, r: 0.8, stop: [5.4, 3.9], label: 'Contact' },
];
