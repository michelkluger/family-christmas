// Made-up visitors for practice mode, so you can watch the pictures grow on your own.
import type { Change, State } from './rules.ts';

type Step = Change extends infer C ? (C extends Change ? Omit<C, 'id' | 'who'> : never) : never;
const VISITS: Step[][] = [
  [
    { kind: 'join', name: 'Nana', skin: '#f7d7bf', hair: 'bun', tint: '#c9d0d0', hat: 'none', sweater: '#3c6fb0', pet: 'cat' },
    { kind: 'place', thing: 'tree', x: 230, y: 405, text: '' },
    { kind: 'square', cloth: '#25616b', motif: 'flake', ink: '#ffffff' },
    { kind: 'hang', x: 560, y: 190, shape: 'ball', paint: '#ffd267', text: 'The year the cake fell over' },
    { kind: 'draw', pts: [0, 1, 2, 3], name: 'Little Sleigh' },
  ],
  [
    { kind: 'join', name: 'Leo', skin: '#ad7148', hair: 'short', tint: '#2c211e', hat: 'beanie', sweater: '#e9a93a', pet: 'dog' },
    { kind: 'place', thing: 'snowman', x: 690, y: 395, text: '' },
    { kind: 'square', cloth: '#ffd267', motif: 'star', ink: '#c4262e' },
    { kind: 'hang', x: 690, y: 330, shape: 'star', paint: '#f2a3b0', text: 'Sledding until dark' },
    { kind: 'draw', pts: [4, 5, 6, 7, 4], name: 'The Kite' },
  ],
  [
    { kind: 'join', name: 'Mia', skin: '#e0ac84', hair: 'long', tint: '#7c4a2a', hat: 'muffs', sweater: '#2f7d4f', pet: 'robin' },
    { kind: 'place', thing: 'lantern', x: 560, y: 375, text: '' },
    { kind: 'square', cloth: '#f2a3b0', motif: 'heart', ink: '#c4262e' },
    { kind: 'hang', x: 500, y: 390, shape: 'bell', paint: '#ffffff', text: 'Singing in the car' },
    { kind: 'draw', pts: [8, 9, 10], name: 'The Candle' },
  ],
  [
    { kind: 'join', name: 'Theo', skin: '#6d432c', hair: 'curly', tint: '#2c211e', hat: 'santa', sweater: '#c4262e', pet: 'none' },
    { kind: 'place', thing: 'tree', x: 1135, y: 450, text: '' },
    { kind: 'square', cloth: '#1f5c3c', motif: 'tree', ink: '#ffd267' },
    { kind: 'hang', x: 640, y: 250, shape: 'ball', paint: '#c4262e', text: 'Beach day with everyone' },
    { kind: 'draw', pts: [15, 11, 12, 13, 14, 11], name: 'Big Fish' },
  ],
  [
    { kind: 'join', name: 'Rosa', skin: '#e0ac84', hair: 'curly', tint: '#7c4a2a', hat: 'beanie', sweater: '#c4262e', pet: 'cat' },
    { kind: 'place', thing: 'wish', x: 245, y: 500, text: 'Pancakes together every morning' },
    { kind: 'square', cloth: '#c4262e', motif: 'heart', ink: '#ffffff' },
    { kind: 'hang', x: 740, y: 440, shape: 'ball', paint: '#ffffff', text: 'Our first pancakes' },
    { kind: 'draw', pts: [16, 17, 18, 19, 20, 21, 22, 16], name: 'The Crown' },
  ],
  [
    { kind: 'join', name: 'Grandpa', skin: '#f7d7bf', hair: 'short', tint: '#c9d0d0', hat: 'santa', sweater: '#2f7d4f', pet: 'dog' },
    { kind: 'place', thing: 'tree', x: 850, y: 375, text: '' },
    { kind: 'square', cloth: '#3c6fb0', motif: 'flake', ink: '#ffd267' },
    { kind: 'hang', x: 600, y: 430, shape: 'star', paint: '#ffd267', text: 'Stories by the fire' },
    { kind: 'draw', pts: [23, 24, 25, 23], name: 'Fir Tree' },
  ],
];
const EXTRAS = ['lights', 'bow', 'star'] as const;

export function nextVisit(s: State, me: string): Change[] {
  const n = VISITS.findIndex((_, i) => !s.people.some((p) => p.id === `sample-${i}`));
  const steps = VISITS[n];
  if (!steps) return [];
  const who = `sample-${n}`;
  const visit = steps.map((step, i) => ({ ...step, id: `${who}-${i}`, who }) as Change);
  // Decorate your newest thing first, so you see others build on your work.
  const add = EXTRAS[n % 3]!;
  const target = [...s.items]
    .reverse()
    .sort((a, b) => Number(b.by === me) - Number(a.by === me))
    .find((i) => !i.adds.some((a) => a.add === add));
  if (target) visit.push({ kind: 'deco', on: target.id, add, id: `${who}-deco`, who });
  return visit;
}
