// The rules of the game. The browser and the GitHub Action both run this file, so they always agree.

/** The last surprise in each picture arrives when this many people have joined. */
export const FAMILY = 7;
export const MAX_PEOPLE = 24;
const MAX_EACH = 40;
/** Pages drop changes here (see mailbox/worker.ts), and the GitHub Action moves them into data/events.json. */
export const MAILBOX = 'https://family-art.snowy-lantern-26.workers.dev';

export const LOOKS = {
  // Saved people point at these by their codes, so only ever add; never change or remove one.
  skin: { '#f7d7bf': 'Light', '#e0ac84': 'Tan', '#ad7148': 'Brown', '#6d432c': 'Deep' },
  hair: { short: 'Short', long: 'Long', curly: 'Curly', bun: 'Bun' },
  tint: {
    '#2c211e': 'Black',
    '#7c4a2a': 'Brown',
    '#8e3b22': 'Auburn',
    '#cf6a2e': 'Ginger',
    '#e0b358': 'Blond',
    '#c9d0d0': 'Silver',
    '#e77fa8': 'Pink',
    '#8054b0': 'Purple',
    '#3c6fb0': 'Blue',
    '#2f7d4f': 'Green',
  },
  hat: { santa: 'Santa hat', beanie: 'Beanie', muffs: 'Earmuffs', none: 'No hat' },
  sweater: {
    '#c4262e': 'Red',
    '#2f7d4f': 'Green',
    '#e9a93a': 'Gold',
    '#3c6fb0': 'Blue',
    '#cf6a2e': 'Orange',
    '#e77fa8': 'Pink',
    '#8054b0': 'Purple',
    '#25616b': 'Teal',
    '#7d1f35': 'Burgundy',
    '#3a3f47': 'Charcoal',
  },
  pet: { cat: 'Cat', dog: 'Dog', robin: 'Robin', none: 'Just me' },
} as const;
export const THINGS = { tree: 'Tree', house: 'House', snowman: 'Snowman', lantern: 'Lantern', wish: 'Wish' } as const;
export const ADDS = { lights: 'Lights', star: 'Star', bow: 'Bow' } as const;
export const INKS = {
  '#ffffff': 'White',
  '#ffd267': 'Gold',
  '#c4262e': 'Red',
  '#1f5c3c': 'Green',
  '#25616b': 'Teal',
  '#3c6fb0': 'Blue',
  '#f2a3b0': 'Pink',
} as const;
export const MOTIFS = { star: 'Star', tree: 'Tree', heart: 'Heart', flake: 'Snowflake' } as const;
export const SHAPES = { ball: 'Ball', bell: 'Bell', star: 'Star' } as const;

type Key<T> = Extract<keyof T, string>;
export type Looks = { [K in keyof typeof LOOKS]: Key<(typeof LOOKS)[K]> };
export type Thing = Key<typeof THINGS>;
export type Add = Key<typeof ADDS>;
export type Ink = Key<typeof INKS>;
export type Motif = Key<typeof MOTIFS>;
export type Shape = Key<typeof SHAPES>;

/** The quilt colour closest to each sweater, for a new person's first square. */
const SWEATER_CLOTH: Record<Looks['sweater'], Ink> = {
  '#c4262e': '#c4262e',
  '#2f7d4f': '#1f5c3c',
  '#e9a93a': '#ffd267',
  '#3c6fb0': '#3c6fb0',
  '#cf6a2e': '#ffd267',
  '#e77fa8': '#f2a3b0',
  '#8054b0': '#3c6fb0',
  '#25616b': '#25616b',
  '#7d1f35': '#c4262e',
  '#3a3f47': '#25616b',
};

/** One thing somebody did. The database is a list of these. */
export type Change = { id: string; who: string } & (
  | ({ kind: 'join'; name: string } & Looks)
  | { kind: 'place'; thing: Thing; x: number; y: number; text: string }
  | { kind: 'deco'; on: string; add: Add }
  | { kind: 'square'; cloth: Ink; motif: Motif; ink: Ink }
  | { kind: 'hang'; x: number; y: number; shape: Shape; paint: Ink; text: string }
  | { kind: 'draw'; pts: number[]; name: string }
  | { kind: 'skate'; ice: boolean }
  | { kind: 'undo'; on: string }
);
export interface Data {
  events: Change[];
  rejected: string[];
}

export type Person = Looks & { id: string; name: string; square: { cloth: Ink; motif: Motif; ink: Ink }; ice?: boolean };
export interface Item {
  id: string;
  by: string;
  thing: Thing;
  x: number;
  y: number;
  text: string;
  adds: { add: Add; by: string }[];
}
export interface Ornament {
  id: string;
  by: string;
  x: number;
  y: number;
  shape: Shape;
  paint: Ink;
  text: string;
}
export interface Constellation {
  id: string;
  by: string;
  pts: number[];
  name: string;
}
export interface State {
  people: Person[];
  items: Item[];
  ornaments: Ornament[];
  sky: Constellation[];
  diary: string[];
}

export const STEPS = [Math.min(3, FAMILY), Math.min(5, FAMILY), FAMILY] as const;
type Moment = [people: number, title: string, when: string];
const when = (n: number) => `when ${n} people have joined`;
export const MOMENTS: Record<'village' | 'quilt' | 'tree' | 'sky', Moment[]> = {
  village: [
    [STEPS[0], 'Northern lights', when(STEPS[0])],
    [STEPS[1], 'The lake opens for skating', when(STEPS[1])],
    [FAMILY, 'Fireworks', when(FAMILY)],
  ],
  quilt: [
    [2, 'Gold stitching', 'joins squares that sit side by side'],
    [FAMILY, 'The shared square', when(FAMILY)],
  ],
  tree: [
    [STEPS[0], 'Fairy lights', when(STEPS[0])],
    [STEPS[1], 'Gifts under the tree', when(STEPS[1])],
    [FAMILY, 'The top star lights up', when(FAMILY)],
  ],
  sky: [
    [STEPS[0], 'Shooting stars', when(STEPS[0])],
    [STEPS[1], 'Full moon', when(STEPS[1])],
    [FAMILY, 'One golden thread', when(FAMILY)],
  ],
};

const HOMES = [
  [150, 350],
  [290, 325],
  [620, 322],
  [760, 335],
  [1080, 350],
  [930, 320],
  [70, 440],
  [450, 318],
  [30, 345],
  [1160, 335],
  [845, 318],
  [215, 365],
  [370, 345],
  [535, 335],
  [1010, 350],
  [110, 395],
  [690, 365],
  [1135, 420],
  [30, 515],
  [310, 400],
  [1165, 480],
  [160, 455],
  [1100, 385],
  [1120, 545],
] as const;
export const STARS: [number, number][] = [
  [100, 110],
  [150, 150],
  [230, 150],
  [260, 105],
  [400, 80],
  [450, 130],
  [400, 200],
  [350, 130],
  [600, 60],
  [600, 120],
  [600, 200],
  [760, 110],
  [830, 80],
  [900, 110],
  [830, 150],
  [715, 80],
  [980, 220],
  [960, 150],
  [1010, 180],
  [1040, 140],
  [1070, 180],
  [1120, 150],
  [1100, 220],
  [180, 330],
  [230, 250],
  [280, 330],
  [420, 300],
  [480, 260],
  [540, 310],
  [600, 270],
  [660, 310],
  [720, 250],
  [780, 300],
  [560, 380],
  [640, 390],
  [480, 370],
  [840, 260],
  [860, 350],
  [340, 270],
  // Drawings point at a star by its place in this list, so only ever add to the end.
  [180, -40],
  [1040, 370],
  [320, -40],
  [450, -40],
  [80, 250],
  [1150, 330],
  [80, 0],
  [80, 370],
  [950, 310],
  [500, 40],
  [180, 60],
  [360, 370],
  [680, 160],
  [250, 10],
  [730, 370],
  [1040, 280],
  [520, 180],
  [300, 200],
  [320, 50],
  [890, 200],
  [1150, 70],
  [150, 230],
  [990, 80],
  [380, 0],
  [760, 190],
  [770, 30],
  [530, 110],
  [80, 180],
  [110, 310],
  [1080, 90],
  [1150, 260],
  [540, 240],
  [660, 220],
  [670, 30],
  [800, 370],
  [910, 260],
  [920, 370],
  [120, 50],
  [440, 20],
  [460, 190],
  [1090, 320],
];

function pick<T extends object>(value: unknown, options: T, what: string): Key<T> {
  if (typeof value !== 'string' || !Object.hasOwn(options, value)) throw new Error(`Unknown ${what}.`);
  return value as Key<T>;
}
function words(value: unknown, max: number, missing: string): string {
  const text = typeof value === 'string' ? value.replace(/\p{C}/gu, '').trim() : '';
  if (!text) throw new Error(missing);
  if (text.length > max) throw new Error(`Keep it under ${max + 1} characters.`);
  return text;
}
function spot(value: unknown, max: number): number {
  if (typeof value !== 'number' || !(value >= 0 && value <= max)) throw new Error('That is outside the picture.');
  return Math.round(value);
}
function ident(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z0-9-]{4,50}$/.test(value)) throw new Error('Bad id.');
  return value;
}

/** Turns untrusted input into a Change that holds only known fields, or throws. */
export function clean(input: unknown): Change {
  if (typeof input !== 'object' || input === null) throw new Error('Not a change.');
  const raw = input as Record<string, unknown>;
  const base = { id: ident(raw.id), who: ident(raw.who) };
  switch (raw.kind) {
    case 'join':
      return {
        ...base,
        kind: 'join',
        name: words(raw.name, 16, 'Type a nickname first.'),
        skin: pick(raw.skin, LOOKS.skin, 'skin tone'),
        hair: pick(raw.hair, LOOKS.hair, 'hair'),
        tint: pick(raw.tint, LOOKS.tint, 'hair colour'),
        hat: pick(raw.hat, LOOKS.hat, 'hat'),
        sweater: pick(raw.sweater, LOOKS.sweater, 'sweater'),
        pet: pick(raw.pet, LOOKS.pet, 'companion'),
      };
    case 'place': {
      const thing = pick(raw.thing, THINGS, 'thing');
      return {
        ...base,
        kind: 'place',
        thing,
        x: spot(raw.x, 1200),
        y: spot(raw.y, 560),
        text: thing === 'wish' ? words(raw.text, 60, 'Write your wish first.') : '',
      };
    }
    case 'deco':
      return { ...base, kind: 'deco', on: ident(raw.on), add: pick(raw.add, ADDS, 'decoration') };
    case 'square':
      return {
        ...base,
        kind: 'square',
        cloth: pick(raw.cloth, INKS, 'cloth'),
        motif: pick(raw.motif, MOTIFS, 'shape'),
        ink: pick(raw.ink, INKS, 'colour'),
      };
    case 'hang':
      return {
        ...base,
        kind: 'hang',
        x: spot(raw.x, 1200),
        y: spot(raw.y, 560),
        shape: pick(raw.shape, SHAPES, 'shape'),
        paint: pick(raw.paint, INKS, 'colour'),
        text: words(raw.text, 60, 'Write a memory first.'),
      };
    case 'draw': {
      const pts = raw.pts;
      if (!Array.isArray(pts) || pts.length > 40 || !pts.every((p) => Number.isInteger(p) && p >= 0 && p < STARS.length))
        throw new Error('Those stars do not exist.');
      if (new Set(pts).size < 2) throw new Error('Join at least 2 stars first.');
      return { ...base, kind: 'draw', pts: pts as number[], name: words(raw.name, 24, 'Give it a name first.') };
    }
    case 'skate':
      if (typeof raw.ice !== 'boolean') throw new Error('On the ice or off it?');
      return { ...base, kind: 'skate', ice: raw.ice };
    case 'undo':
      return { ...base, kind: 'undo', on: ident(raw.on) };
    default:
      throw new Error('Unknown change.');
  }
}

export const emptyState = (): State => ({ people: [], items: [], ornaments: [], sky: [], diary: [] });
export const nameOf = (s: State, id: string) => s.people.find((p) => p.id === id)?.name ?? 'Someone';
export const lakeOpen = (s: State) => s.people.length >= STEPS[1];
/** Until someone chooses, the 2nd, 3rd and 4th to join skate, so the lake is never empty when it opens. */
export const skates = (s: State, p: Person) => lakeOpen(s) && (p.ice ?? [1, 2, 3].includes(s.people.indexOf(p)));
const onLake = (x: number, y: number) => ((x - 890) / 195) ** 2 + ((y - 460) / 58) ** 2 < 1;
const nearFire = (x: number, y: number) => Math.hypot(x - 480, (y - 430) * 2) < 60;

/** Adds one change to the picture, or throws a message people can read and leaves the picture alone. */
export function apply(s: State, c: Change): void {
  const { id, who } = c;
  const me = s.people.find((p) => p.id === who);
  const note = (text: string) => s.diary.unshift(text);

  if (c.kind === 'join') {
    if (s.people.some((p) => p.id !== who && p.name.toLowerCase() === c.name.toLowerCase()))
      throw new Error('Someone already uses that name. Try another.');
    const { skin, hair, tint, hat, sweater, pet, name } = c;
    const looks = { skin, hair, tint, hat, sweater, pet, name };
    if (me) {
      Object.assign(me, looks);
      note(`${name} has a new look`);
      return;
    }
    const home = HOMES[s.people.length];
    if (!home || s.people.length >= MAX_PEOPLE) throw new Error('The village is full.');
    s.people.push({ ...looks, id: who, square: { cloth: SWEATER_CLOTH[sweater], motif: 'star', ink: '#ffffff' } });
    s.items.push({ id: `home-${who}`, by: who, thing: 'house', x: home[0], y: home[1], text: '', adds: [] });
    note(`${name} moved in and a house lit up`);
    const news = Object.values(MOMENTS)
      .flat()
      .filter((m) => m[0] === s.people.length)
      .map((m) => m[1]);
    if (news.length) note(`New: ${news.join(', ').toLowerCase()}`);
    return;
  }

  if (!me) throw new Error('Make your character first.');
  const made = [...s.items, ...s.ornaments, ...s.sky].filter((o) => o.by === who).length;
  if (made >= MAX_EACH && (c.kind === 'place' || c.kind === 'hang' || c.kind === 'draw'))
    throw new Error('You have filled your share. Decorate what others made.');

  switch (c.kind) {
    case 'place':
      if (c.y < 305) throw new Error('Tap lower down, on the snow.');
      if (onLake(c.x, c.y)) throw new Error('Keep the lake clear for skating.');
      if (nearFire(c.x, c.y)) throw new Error('That is too close to the campfire.');
      s.items.push({ id, by: who, thing: c.thing, x: Math.max(35, Math.min(1165, c.x)), y: Math.min(545, c.y), text: c.text, adds: [] });
      note(`${me.name} added a ${THINGS[c.thing].toLowerCase()}`);
      break;
    case 'deco': {
      const item = s.items.find((i) => i.id === c.on);
      if (!item) throw new Error('That is not there any more.');
      if (item.adds.some((a) => a.add === c.add)) throw new Error('It already has that.');
      item.adds.push({ add: c.add, by: who });
      const owner = item.by === who ? 'their own' : `${nameOf(s, item.by)}'s`;
      note(`${me.name} put ${c.add === 'lights' ? 'lights' : `a ${c.add}`} on ${owner} ${THINGS[item.thing].toLowerCase()}`);
      break;
    }
    case 'square':
      me.square = { cloth: c.cloth, motif: c.motif, ink: c.ink };
      note(`${me.name} sewed a quilt square`);
      break;
    case 'hang':
      if (c.y < 60 || c.y > 495 || Math.abs(c.x - 600) > (c.y - 45) * 0.67) throw new Error('Tap on the tree itself.');
      s.ornaments.push({ id, by: who, x: c.x, y: c.y, shape: c.shape, paint: c.paint, text: c.text });
      note(`${me.name} hung an ornament`);
      break;
    case 'draw':
      s.sky.push({ id, by: who, pts: c.pts, name: c.name });
      note(`${me.name} drew ${c.name}`);
      break;
    case 'skate':
      me.ice = c.ice;
      note(`${me.name} ${c.ice ? 'went skating' : 'left the lake'}`);
      break;
    case 'undo': {
      const list = [s.items, s.ornaments, s.sky].find((l) => l.some((o) => o.id === c.on));
      const at = list?.findIndex((o) => o.id === c.on) ?? -1;
      const target = list?.[at];
      if (!list || !target || target.by !== who || target.id === `home-${who}`) throw new Error('You can only take back your own things.');
      if ('adds' in target && target.adds.some((a) => a.by !== who)) throw new Error('Someone decorated it, so it stays.');
      list.splice(at, 1);
      note(`${me.name} took something back`);
    }
  }
}

/** Replays the list of changes into a picture. */
export function replay(changes: Change[]): State {
  const s = emptyState();
  for (const c of changes) {
    try {
      apply(s, clean(c));
    } catch {
      // A change that no longer fits (rules edited, or it clashed) is left out; the rest still draws.
    }
  }
  return s;
}

/** Adds submitted batches (the text of each mailbox message) to the database. Repeats are ignored. */
export function merge(data: Data, batches: string[]): Data {
  const events = [...data.events];
  const rejected = [...data.rejected];
  const seen = new Set([...events.map((e) => e.id), ...rejected]);
  const s = replay(events);
  for (const batch of batches) {
    let list: unknown;
    try {
      list = JSON.parse(batch);
    } catch {
      continue;
    }
    if (!Array.isArray(list)) continue;
    for (const raw of list.slice(0, 50)) {
      const id: unknown = raw?.id;
      if (typeof id !== 'string' || seen.has(id)) continue;
      try {
        const change = clean(raw);
        apply(s, change);
        events.push(change);
      } catch {
        if (!/^[a-z0-9-]{4,50}$/.test(id)) continue;
        rejected.push(id);
      }
      seen.add(id);
    }
  }
  return { events, rejected };
}
