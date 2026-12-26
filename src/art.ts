// Everything that is drawn. Each function returns SVG markup.
import {
  FAMILY,
  STARS,
  STEPS,
  THINGS,
  nameOf,
  skates,
  type Add,
  type Looks,
  type Motif,
  type Person,
  type Shape,
  type State,
  type Thing,
} from './rules.ts';

export const esc = (text: string) => text.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// TALL is the layout for phones held upright. Saved places are always in wide coordinates (1200 by 560);
// a tall village shows the left half on an upper slope and the right half on a lower one, so it fits the width.
export const tallSpot = (x: number, y: number): [number, number] => [30 + (x % 600) * 0.9, 180 + (y - 305) * 0.8 + (x >= 600 ? 200 : 0)];
export function fromTall(x: number, y: number): [number, number] {
  const low = y > 376;
  const across = Math.max(0, Math.min(599, (x - 30) / 0.9));
  return low ? [600 + across, Math.max(306, 305 + (y - 380) / 0.8)] : [across, 305 + (y - 180) / 0.8];
}
export function starAt(i: number, tall: boolean): [number, number] {
  const [x, y] = STARS[i]!;
  return !tall ? [x, y] : x > 620 ? [x - 580, y + 430] : [x - 50, y + 70];
}
/** Rows of 8, for the tall layout. */
const rows =
  (n: number, middle: number, y: number) =>
  (i: number): [number, number] => {
    const row = Math.floor(i / 8);
    return [middle + ((i % 8) - (Math.min(8, n - row * 8) - 1) / 2) * 66, y + row * 45];
  };
const extraRows = (n: number) => Math.max(0, Math.ceil(n / 8) - 1) * 45;
/** A picture's viewBox and its markup. */
type Picture = [box: string, markup: string];

// top of the drawing, half its width, and where decorations sit
const SIZE: Record<Thing, [number, number, number]> = {
  tree: [96, 26, 42],
  house: [82, 32, 38],
  snowman: [62, 16, 26],
  lantern: [66, 12, 36],
  wish: [60, 24, 44],
};
const SPOTS: [number, number][] = [
  [415, 460],
  [548, 460],
  [375, 425],
  [590, 430],
  [335, 470],
  [635, 475],
  [470, 535],
  [265, 540],
  [560, 535],
  [380, 535],
  [655, 535],
  [180, 535],
  [740, 540],
  [300, 495],
  [815, 545],
  [225, 490],
  [890, 547],
  [600, 500],
  [965, 545],
  [425, 505],
  [1040, 540],
  [100, 540],
  [700, 495],
  [520, 495],
];
/** Small pictures for the buttons. */
const small = (box: string, markup: string) => `<svg viewBox="${box}" aria-hidden="true" fill="currentColor">${markup}</svg>`;
export function picture(group: string, value: string, look: Looks): string | null {
  if (group === 'thing') {
    const size = SIZE[value as Thing][0] + 8;
    return small(`${-size / 2} ${4 - size} ${size} ${size}`, ART[value as Thing]);
  }
  if (group === 'deco')
    return small({ star: '-18 -114 36 36', bow: '-16 -51 32 32', lights: '-27 -60 54 54' }[value as Add], extra(value as Add, 'tree'));
  if (group === 'motif') return small('-72 -72 144 144', MOTIF[value as Motif]);
  if (group === 'shape') return small('-24 -24 48 48', SHAPE[value as Shape]);
  if (group === 'look-hair') return small('-27 -100 54 54', person({ ...look, hat: 'none', hair: value as Looks['hair'] }));
  if (group === 'look-hat') return small('-27 -100 54 54', person({ ...look, hat: value as Looks['hat'] }));
  if (group === 'look-pet') return value === 'none' ? null : small('12 -38 44 44', pets[value as Looks['pet']]);
  return null;
}

/** People standing in rows; whoever is further back is drawn first. */
const crowd = (people: Person[], scale: number, spot: (i: number) => [number, number]) =>
  people
    .map((p, i) => ({ p, at: spot(i) }))
    .sort((a, b) => a.at[1] - b.at[1])
    .map(({ p, at }) => `<g transform="translate(${at.join()}) scale(${scale})" pointer-events="none">${person(p)}</g>`)
    .join('');
/** Everyone's own place on the ice, in the order they joined. */
const SKATERS: [number, number][] = [
  [890, 432],
  [800, 455],
  [890, 485],
  [975, 458],
  [745, 470],
  [1035, 470],
  [830, 490],
  [955, 492],
  [810, 430],
  [970, 430],
  [850, 468],
  [930, 468],
  [770, 488],
  [1010, 488],
  [850, 445],
  [930, 447],
  [770, 440],
  [1010, 440],
  [860, 505],
  [920, 505],
  [850, 415],
  [930, 415],
  [890, 455],
  [890, 510],
];
const pets: Record<Looks['pet'], string> = {
  none: '',
  cat: '<path d="M24-1q-3-15 7-18l0-9 5 4h5l5-4v11q-2 6-6 7l1 9z" fill="#e08a3c"/><path d="M26-3q-12 0-8-14" fill="none" stroke="#e08a3c" stroke-width="4" stroke-linecap="round"/><circle cx="36" cy="-19" r="1.4"/><circle cx="42" cy="-19" r="1.4"/>',
  dog: '<path d="M23 0v-15h18v15h-5v-7h-8v7z" fill="#a8703f"/><rect x="33" y="-28" width="17" height="14" rx="6" fill="#a8703f"/><path d="M34-28q-5 4-2 12l5-3z" fill="#6b4223"/><circle cx="43" cy="-22" r="1.5"/><circle cx="50" cy="-20" r="2.4"/><path d="M23-14q-7-3-6-10" stroke="#a8703f" stroke-width="4" fill="none" stroke-linecap="round"/>',
  robin:
    '<path d="M31-5v5M36-5v5" stroke="#6b4223" stroke-width="2"/><ellipse cx="33" cy="-12" rx="11" ry="9" fill="#7a5a44"/><circle cx="37" cy="-11" r="6.5" fill="#d9482f"/><circle cx="38" cy="-20" r="6" fill="#7a5a44"/><path d="M44-21l6 2-6 2z" fill="#e9a93a"/><circle cx="40" cy="-21" r="1.4"/>',
};
export function person(p: Looks): string {
  const back = {
    long: '<path d="M-17-64q0-19 17-19t17 19v25h-34z"/>',
    bun: '<circle cy="-84" r="8"/>',
    curly:
      '<circle cx="-14" cy="-64" r="8"/><circle cx="14" cy="-64" r="8"/><circle cx="-11" cy="-75" r="8"/><circle cx="11" cy="-75" r="8"/><circle cy="-80" r="8"/>',
    short: '',
  }[p.hair];
  const hat = {
    none: '',
    santa:
      '<path d="M-15-72q3-25 22-23q12 4 14 18q-9-6-9 5z" fill="#c4262e"/><rect x="-18" y="-76" width="36" height="8" rx="4" fill="#fff"/><circle cx="21" cy="-76" r="5" fill="#fff"/>',
    beanie:
      '<path d="M-16-71q0-21 16-21t16 21z" fill="#25616b"/><rect x="-17" y="-75" width="34" height="8" rx="3" fill="#8fc9d6"/><circle cy="-94" r="6" fill="#fff"/>',
    muffs:
      '<path d="M-16-63q0-20 16-20t16 20" fill="none" stroke="#25616b" stroke-width="3"/><circle cx="-16" cy="-62" r="6" fill="#e5788a"/><circle cx="16" cy="-62" r="6" fill="#e5788a"/>',
  }[p.hat];
  return `<ellipse cx="6" cy="1" rx="30" ry="5" fill="#12333b" opacity=".2"/><g fill="${p.tint}">${back}</g>
 <path d="M-7-18v14M7-18v14" stroke="#2d4650" stroke-width="9"/><path d="M-13-2h11M3-2h11" stroke="#4d2f25" stroke-width="7" stroke-linecap="round"/>
 <path d="M-12-41l-8 17M12-41l8 17" stroke="${p.sweater}" stroke-width="8" stroke-linecap="round"/><circle cx="-21" cy="-21" r="4.5" fill="${p.skin}"/><circle cx="21" cy="-21" r="4.5" fill="${p.skin}"/>
 <rect x="-14" y="-47" width="28" height="33" rx="9" fill="${p.sweater}"/><path d="M6-47q8 1 8 9v15q0 8-8 9z" fill="#12333b" opacity=".16"/>
 <path d="M-13-30l4-5 4 5 5-5 4 5 4-5 5 5" fill="none" stroke="#fff" stroke-width="2.5"/>
 <circle cy="-62" r="15" fill="${p.skin}"/><path d="M-15-62q-1-17 15-17t15 17q-6-9-14-9t-16 9" fill="${p.tint}"/>
 <circle cx="-5" cy="-61" r="1.8"/><circle cx="5" cy="-61" r="1.8"/><path d="M-5-55q5 5 10 0" fill="none" stroke="#5a2a22" stroke-width="1.8" stroke-linecap="round"/>${hat}${pets[p.pet]}`;
}
const ART: Record<Thing, string> = {
  tree: '<path d="M-5 0v-16h10v16" fill="#6d4232"/><path d="M0-92l17 28h-8l15 24h-9l17 28q-32 9-64 0l17-28h-9l15-24h-8z" fill="#2f7d4f"/><path d="M0-92l17 28h-8l15 24h-9l17 28q-16 5-32 5 8-40 0-85" fill="#1f5c3c"/><path d="M0-92l9 15q-5-3-9 0t-9 0zM-17-46l5-8 6 6zM-25-18l8-12 8 8z" fill="#fff"/>',
  house:
    '<rect x="-29" y="-42" width="58" height="42" fill="#b9473c"/><path d="M12-42h17v42h-17z" fill="#8f3430"/><rect x="13" y="-76" width="9" height="20" fill="#7a3a33"/><path d="M-37-38l37-38 37 38z" fill="#fff"/><path d="M0-76l37 38h-14z" fill="#cfe1e0"/><rect x="-6" y="-24" width="13" height="24" rx="2" fill="#3d2a2a"/><path d="M-24-29h13v13h-13zM12-29h12v13h-12z" fill="#ffd267"/><path d="M-17-29v13M18-29v13" stroke="#8f3430" stroke-width="2"/>',
  snowman:
    '<circle cy="-15" r="16" fill="#fff"/><circle cy="-40" r="12" fill="#fff"/><path d="M4-1a16 16 0 0 0 3-28a12 12 0 0 0-2-22q9 3 7 13l-2 7q10 6 6 20t-12 10" fill="#b8d3d5"/><path d="M-9-50h18M-6-51v-11h12v11" fill="#25363c" stroke="#25363c" stroke-width="3"/><circle cx="-4" cy="-42" r="1.6"/><circle cx="4" cy="-42" r="1.6"/><path d="M0-39l11 2-11 2z" fill="#ec7a2d"/><path d="M-14-20l-13-10M14-20l13-10" stroke="#6d4232" stroke-width="3"/>',
  lantern:
    '<circle cy="-46" r="34" fill="url(#glow)"/><path d="M0 0v-34" stroke="#25363c" stroke-width="5"/><path d="M-9-34h18l3-20h-24z" fill="#ffd267"/><path d="M-13-54l13-11 13 11zM-10-36h20v4h-20z" fill="#25363c"/>',
  wish: '<path d="M0 0v-30" stroke="#6d4232" stroke-width="6"/><path d="M-26-56h44l10 13-10 13h-44z" fill="#d99a5b"/><path d="M-18-48h30M-18-39h22" stroke="#6d4232" stroke-width="3"/><path d="M-26-57h44" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
};
function extra(k: Add, t: Thing): string {
  const [top, w, mid] = SIZE[t];
  if (k == 'star')
    return `<path transform="translate(0,${-top})" d="M0-11l3.5 7 8 1-6 5.5 1.5 8-7-4-7 4 1.5-8-6-5.5 8-1z" fill="#ffd267" stroke="#e09a2b"/>`;
  if (k == 'bow')
    return `<path transform="translate(0,${-mid})" d="M0 0l-11-7v14zl11-7v14zM0 0l-5 14M0 0l5 14" fill="#e5383b" stroke="#fff" stroke-width="1.5"/>`;
  return [-1, -0.5, 0, 0.5, 1]
    .map(
      (x, i) =>
        `<circle cx="${x * w * 0.8}" cy="${-mid + 14 - x * x * 8}" r="4" fill="${['#ffd267', '#ff8fa3', '#8fe3ff'][i % 3]}" stroke="#fff"/>`,
    )
    .join('');
}
const star = (r: number) =>
  'M' +
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      k = i % 2 ? r * 0.45 : r;
    return (Math.cos(a) * k).toFixed(1) + ' ' + (Math.sin(a) * k).toFixed(1);
  }).join('L') +
  'z';
const MOTIF: Record<Motif, string> = {
  star: `<path d="${star(62)}"/>`,
  tree: '<path d="M0-62L38-8H22L50 48H9V62H-9V48H-50L-22-8H-38z"/>',
  heart: '<path d="M0 54C-95-8-45-76 0-28C45-76 95-8 0 54z"/>',
  flake: [0, 60, 120]
    .map(
      (a) =>
        `<path transform="rotate(${a})" d="M0-60V60M-16-52L0-36 16-52M-16 52L0 36 16 52" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>`,
    )
    .join(''),
};
const SHAPE: Record<Shape, string> = {
  ball: '<circle r="17"/><path d="M-16-5q16 9 32 0M-16 5q16 9 32 0" fill="none" stroke="#fff" stroke-width="2.5"/>',
  bell: '<path d="M-17 13q6-6 6-16a11 11 0 0 1 22 0q0 10 6 16z"/><circle cy="16" r="4"/>',
  star: `<path d="${star(20)}"/>`,
};

const scale = (y: number) => 0.65 + ((y - 300) / 260) * 0.6;

export function villagePicture(s: State, selected: string | null, fresh: string | null, tall: boolean): string {
  const at = (x: number, y: number) => (tall ? tallSpot(x, y) : [x, y]);
  const size = (y: number) => scale(y) * (tall ? 0.85 : 1) * (s.people.length > 10 ? 1 : 1.25);
  const things = s.items.map((i): [number, string] => [
    at(i.x, i.y)[1]!,
    `<g transform="translate(${at(i.x, i.y).join()}) scale(${size(i.y)})" id="item-${i.id}" data-item="${i.id}" tabindex="0" role="button" aria-label="${esc(nameOf(s, i.by))}'s ${THINGS[i.thing].toLowerCase()}, decorate" class="${selected === i.id ? 'sel' : ''}"><g class="${fresh === i.id ? 'pop' : ''}"><ellipse cx="8" cy="1" rx="${SIZE[i.thing][1] + 6}" ry="6" fill="#12333b" opacity=".18"/>${ART[i.thing]}${i.adds.map((a) => extra(a.add, i.thing)).join('')}</g><rect class="ring" x="-38" y="${-SIZE[i.thing][0] - 12}" width="76" height="${SIZE[i.thing][0] + 20}" rx="12"/></g>`,
  ]);
  const names: string[] = []; // drawn last, so a house in front never hides one
  const folk = s.people.map((p, i): [number, string] => {
    const ice = skates(s, p);
    const [x, y] = (ice ? SKATERS : SPOTS)[i]!;
    const wrap = (inner: string) =>
      `<g transform="translate(${at(x, y).join()}) scale(${size(y) * 0.8})" pointer-events="none"><g class="${ice ? 'skate' : ''}" style="animation-delay:-${i * 2}s">${inner}</g></g>`;
    names.push(
      wrap(
        `<text y="${tall ? 26 : Math.min(20, (550 - y) / (size(y) * 0.8))}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="${tall ? 25 : 17}" fill="#12333b" stroke="#eef5f3" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(p.name)}</text>`,
      ),
    );
    return [at(x, y)[1]!, wrap(person(p))];
  });
  return [...things, ...folk]
    .sort((a, b) => a[0] - b[0])
    .map((a) => a[1])
    .concat(names)
    .join('');
}

/** One quilt square, 230 wide. */
export function patch(p: Person, x: number, y: number, tall = false): string {
  const label = tall ? 196 : 120;
  const { cloth, motif, ink } = p.square;
  return `<g transform="translate(${x},${y})"><rect width="230" height="230" fill="${cloth}"/><path d="M0 0h52L0 52zM230 0v52l-52-52zM0 230v-52l52 52zM230 230h-52l52-52z" fill="${ink}" opacity=".55"/><g transform="translate(115,102)" fill="${ink}" color="${ink}">${MOTIF[motif]}</g><rect x="9" y="9" width="212" height="212" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 7" opacity=".8"/><rect x="${115 - label / 2}" y="${tall ? 174 : 181}" width="${label}" height="${tall ? 36 : 28}" rx="14" fill="#fff"/><text x="115" y="201" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="${tall ? Math.min(26, 300 / p.name.length) : 17}" fill="#12333b">${esc(p.name)}</text></g>`;
}

export function quiltPicture(s: State, tall: boolean): Picture {
  const n = s.people.length,
    spaces = Math.max(FAMILY, n),
    cols = tall ? (spaces < 15 ? 3 : 4) : Math.ceil((spaces + 1) / (spaces < 12 ? 2 : spaces < 18 ? 3 : 4)),
    rows = Math.ceil((spaces + 1) / cols),
    last = cols * rows - 1,
    done = n >= FAMILY;
  const wide = cols * 230,
    high = rows * 230,
    zoom = tall ? 1 : Math.min(1, 1100 / (wide + 28), 500 / (high + 28));
  const at = (i: number): [number, number] => [(i % cols) * 230, Math.floor(i / cols) * 230];
  const [left, top] = tall ? [20, 20] : [600 - (wide * zoom) / 2, 275 - (high * zoom) / 2];
  let out = `<rect width="1200" height="${tall ? high + 40 : 560}" fill="#7b4b36"/>${tall ? '' : '<path d="M0 95H1200M0 230H1200M0 365H1200M0 490H1200" stroke="#643a2a" stroke-width="4"/>'}<g transform="translate(${left},${top}) scale(${zoom})"><rect x="-6" y="6" width="${wide + 24}" height="${rows * 230 + 24}" rx="14" fill="#3f2419" opacity=".5"/><rect x="-14" y="-14" width="${wide + 28}" height="${rows * 230 + 28}" rx="12" fill="#e8dcc6"/>`;
  for (let i = 0; i <= last; i++) {
    const [x, y] = at(i),
      p = s.people[i];
    if (p) out += patch(p, x, y, tall);
    else if (i < last)
      out += `<rect x="${x}" y="${y}" width="230" height="230" fill="#f4ecdc"/><rect x="${x + 12}" y="${y + 12}" width="206" height="206" fill="none" stroke="#bda98a" stroke-width="2.5" stroke-dasharray="9 7"/>`;
    else
      out +=
        `<rect x="${x}" y="${y}" width="230" height="230" fill="${done ? '#12333b' : '#dfe9e2'}"/><text x="${x + 115}" y="${y + 212}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="${tall ? 23 : 17}" fill="${done ? '#fff' : '#12333b'}">Made by all of us</text>` +
        s.people
          .map((q, j) => {
            const a = (j * 2 * Math.PI) / spaces,
              { cloth, motif } = q.square,
              ink = cloth === '#1f5c3c' || cloth === '#25616b' ? '#8fe3c4' : done || cloth !== '#ffffff' ? cloth : '#12333b';
            return `<g transform="translate(${x + 115 + Math.cos(a) * 68},${y + 100 + Math.sin(a) * 66}) scale(${0.38 * Math.min(1, 9 / spaces)})" fill="${ink}" color="${ink}">${MOTIF[motif]}</g>`;
          })
          .join('');
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i);
    if (i % cols) out += `<path d="M${x} ${y + 6}v218" stroke="#ffd267" stroke-width="6" stroke-dasharray="12 8"/>`;
    if (i >= cols) out += `<path d="M${x + 6} ${y}h218" stroke="#ffd267" stroke-width="6" stroke-dasharray="12 8"/>`;
  }
  return [tall ? `0 0 ${wide + 40} ${high + 40}` : '0 0 1200 560', out + '</g>'];
}
export function treePicture(s: State, seen: string | null, tall: boolean): Picture {
  const n = s.people.length;
  const high = tall ? 645 + extraRows(n) : 560;
  const markup = `<rect width="1200" height="560" fill="#8f2f3a"/><path d="${Array.from({ length: 15 }, (_, i) => 'M' + (40 + i * 80) + ' 0V450').join('')}" stroke="#a23a45" stroke-width="22"/><rect y="450" width="1200" height="${high - 450}" fill="#c98a55"/><rect y="440" width="1200" height="16" fill="#f3e3cf"/>
  <g class="wide-only"><rect x="110" y="70" width="190" height="230" rx="6" fill="#f3e3cf"/><rect x="124" y="84" width="162" height="202" fill="#17444f"/><circle cx="240" cy="130" r="20" fill="#fbf3dc"/><path d="M124 250q80-40 162-8v44H124z" fill="#eef5f3"/><path d="M205 84v202M124 185h162" stroke="#f3e3cf" stroke-width="8"/></g>
  <ellipse cx="620" cy="520" rx="260" ry="20" fill="#7a4a2a" opacity=".5"/><path d="M572 480h56l-8 40h-40z" fill="#5d3527"/>
  <path class="hang" d="M600 45L700 200H668L775 335H735L850 490Q600 530 350 490L465 335H425L532 200H500z" fill="#2f7d4f"/><path class="hang" d="M600 45L700 200H668L775 335H735L850 490Q730 512 640 510Q700 300 600 45z" fill="#1f5c3c"/>
  <path transform="translate(600,42)" d="${star(34)}" fill="${n >= FAMILY ? '#ffd267' : '#b99a62'}" pointer-events="none"/>${n >= FAMILY ? '<circle cx="600" cy="42" r="95" fill="url(#glow)" pointer-events="none"/>' : ''}
  ${
    n >= STEPS[0]
      ? [
          [520, 205, 680],
          [450, 340, 750],
          [385, 470, 815],
        ]
          .map(
            ([a, y, b]) =>
              `<path d="M${a} ${y}Q600 ${y + 60} ${b} ${y - 8}" fill="none" stroke="#12333b" stroke-width="2" pointer-events="none"/>` +
              Array.from({ length: 9 }, (_, i) => {
                const t = (i + 0.5) / 9;
                return `<circle cx="${(1 - t) ** 2 * a + 2 * t * (1 - t) * 600 + t * t * b}" cy="${(1 - t) ** 2 * y + 2 * t * (1 - t) * (y + 60) + t * t * (y - 8)}" r="5" fill="${['#ffd267', '#ff8fa3', '#8fe3ff'][i % 3]}" pointer-events="none"/>`;
              }).join(''),
          )
          .join('')
      : ''
  }
  ${
    n >= STEPS[1]
      ? (
          [
            [455, '#3c6fb0', '#ffd267'],
            [525, '#ffd267', '#c4262e'],
            [690, '#f2a3b0', '#ffffff'],
          ] as [number, string, string][]
        )
          .map(
            ([x, a, b]) =>
              `<rect x="${x}" y="490" width="58" height="46" fill="${a}"/><path d="M${x + 29} 490v46M${x} 508h58M${x + 29} 490l-14-12M${x + 29} 490l14-12" stroke="${b}" stroke-width="7" stroke-linecap="round"/>`,
          )
          .join('')
      : ''
  }
  ${s.ornaments.map((o, i) => `<g id="orn-${i}" data-orn="${o.id}" tabindex="0" role="button" aria-label="${esc(nameOf(s, o.by))}'s ornament" transform="translate(${o.x},${o.y})"><circle r="34" fill="transparent"/><circle r="25" fill="${seen === o.id ? '#fff' : 'transparent'}" opacity=".5"/><path d="M0-28v12" stroke="#ffd267" stroke-width="3"/><g fill="${o.paint}">${SHAPE[o.shape]}</g></g>`).join('')}${crowd(
    s.people,
    tall ? 0.85 : n > 8 ? 0.8 : 1.15,
    tall
      ? rows(n, 600, 628)
      : (i) => {
          // More than 12 people stand in two rows on each side.
          const pair = Math.floor(i / 2),
            back = n > 12 && pair % 2 === 1;
          const k = (n > 12 ? Math.floor(pair / 2) : pair) * (n > 8 ? 55 : 82) - (back ? 27 : 0);
          return [i % 2 ? 905 + k : 330 - k, back ? 478 : 538];
        },
  )}`;
  return [tall ? `330 0 540 ${high}` : '0 0 1200 560', markup];
}
/** Everyone's own line colour. Steps of 137.5 degrees keep neighbours far apart. */
export const glow = (s: State, who: string) => `hsl(${(s.people.findIndex((p) => p.id === who) * 137.5 + 45) % 360}, 95%, 78%)`;
export function skyPicture(s: State, line: number[], tall: boolean, me: string): Picture {
  const n = s.people.length;
  const lit = new Set([...s.sky.flatMap((c) => c.pts), ...line]),
    pl = (p: number[]) => p.map((i) => starAt(i, tall).join()).join(' ');
  const [wide, high] = tall ? [600, 935 + extraRows(n)] : [1200, 560];
  const [mx, my, mr] = tall ? [38, 545, 26] : [930, 52, 30];
  const label = (c: State['sky'][number]) => {
    const middle = c.pts.reduce((a, i) => a + starAt(i, tall)[0], 0) / c.pts.length;
    const half = tall ? c.name.length * 6.5 + 8 : 0;
    return Math.max(half, Math.min(wide - half, middle));
  };
  const top = tall ? 0 : 70; // the wide sky starts above zero
  const at: (i: number) => [number, number] = tall
    ? rows(n, 300, 918)
    : (i) => {
        const j = i % 12;
        return [(i < 12 ? 600 : 643) + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * (n > 8 ? 87 : 100), i < 12 ? 535 : 480];
      };
  const markup = `<rect y="${-top}" width="${wide}" height="${high + top}" fill="url(#sky)"/><g fill="#f3faf6" opacity=".45">${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 197) % wide}" cy="${((i * 187) % (high + top - 140)) - top}" r="1.2"/>`).join('')}</g>
  <circle cx="${mx}" cy="${my}" r="${mr}" fill="#fbf3dc"/>${n < STEPS[1] ? `<circle cx="${mx - 10 - (n * 24) / STEPS[1]}" cy="${my - 8}" r="${mr}" fill="${tall ? '#30706f' : '#143f4a'}"/>` : ''}
  ${n >= STEPS[0] ? `<g transform="translate(${tall ? -150 : 0})"><path d="M300 40l-90 34M700 30l-70 26" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="210" cy="74" r="5" fill="#fff"/><circle cx="630" cy="56" r="5" fill="#fff"/></g>` : ''}
  ${n >= FAMILY && s.sky.length > 1 ? `<polyline points="${pl(s.sky.map((c) => c.pts[0]!))}" fill="none" stroke="#ffd267" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>` : ''}
  ${s.sky.map((c) => `<polyline points="${pl(c.pts)}" fill="none" stroke="${glow(s, c.by)}" stroke-width="4" stroke-linejoin="round"/><text x="${label(c)}" y="${Math.max(...c.pts.map((i) => starAt(i, tall)[1])) + 30}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="${tall ? 22 : 18}" fill="${glow(s, c.by)}" stroke="#143f4a" stroke-width="4" paint-order="stroke">${esc(c.name)}</text>`).join('')}
  <polyline points="${pl(line)}" fill="none" stroke="${glow(s, me)}" stroke-width="5"/>
  ${STARS.map((_, i) => `<g id="star-${i}" data-star="${i}" tabindex="0" role="button" aria-label="Star ${i + 1}" transform="translate(${starAt(i, tall).join()})"><circle r="26" fill="transparent"/><path d="${star(lit.has(i) ? 12 : 8)}" fill="${line.includes(i) ? glow(s, me) : '#fff'}"/></g>`).join('')}
  <path d="${tall ? `M0 850Q150 820 310 840T600 835V${high}H0z` : 'M0 470Q300 400 620 455T1200 440V560H0z'}" fill="#d5ebe6"/>${s.people.map((p, i) => `<ellipse cx="${at(i)[0]}" cy="${at(i)[1]}" rx="${tall ? 27 : 33}" ry="8" fill="${glow(s, p.id)}" stroke="#143f4a" stroke-width="1.5"/>`).join('')}${crowd(s.people, tall ? 0.78 : 0.95, at)}`;
  return [`0 ${-top} ${wide} ${high + top}`, markup];
}

// Scenery that never changes, drawn once
export function scenery(): Record<'stars' | 'pines' | 'snow' | 'fireworks', string> {
  return {
    stars: Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 197) % 1200}" cy="${(i * 83) % 230}" r="${1 + (i % 3) * 0.5}"/>`).join(
      '',
    ),
    pines: Array.from({ length: 34 }, (_, i) => {
      const x = i * 37,
        h = 34 + ((i * 13) % 26),
        y = 296;
      return `<path d="M${x} ${y - h}l14 ${h}h-28z"/>`;
    }).join(''),
    snow: Array.from(
      { length: 40 },
      (_, i) =>
        `<circle class="flake" cx="${(i * 211) % 1200}" cy="${((i * 97) % 560) - 280}" r="${1.5 + (i % 3)}" style="animation-delay:-${(i * 1.7) % 11}s"/>`,
    ).join(''),
    fireworks: (
      [
        [220, 110, '#ffd267'],
        [520, 80, '#ff8fa3'],
        [780, 120, '#8fe3ff'],
      ] as [number, number, string][]
    )
      .map(
        ([x, y, c], j) =>
          `<g class="burst" style="animation-delay:${j * 0.8}s" stroke="${c}" stroke-width="4" stroke-linecap="round">${Array.from(
            { length: 14 },
            (_, i) => {
              const a = (i * Math.PI) / 7,
                p = (r: number) => x + Math.cos(a) * r + ' ' + (y + Math.sin(a) * r);
              return `<path d="M${p(24)}L${p(66)}"/>`;
            },
          ).join('')}</g>`,
      )
      .join(''),
  };
}
