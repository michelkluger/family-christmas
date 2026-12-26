// The page: tabs, forms and taps.
import {
  ADDS,
  INKS,
  LOOKS,
  MAX_PEOPLE,
  MOMENTS,
  MOTIFS,
  SHAPES,
  STARS,
  STEPS,
  THINGS,
  apply,
  clean,
  lakeOpen,
  nameOf,
  replay,
  skates,
  type Add,
  type Change,
  type Ink,
  type Looks,
  type Motif,
  type Shape,
  type State,
  type Thing,
} from './rules.ts';
import {
  esc,
  fromTall,
  glow,
  patch,
  person,
  picture,
  quiltPicture,
  scenery,
  skyPicture,
  starAt,
  treePicture,
  villagePicture,
} from './art.ts';
import { icon, type Icon } from './icons.ts';
import { nextVisit } from './samples.ts';
import * as store from './store.ts';

type View = keyof typeof MOMENTS;
type Step = Change extends infer C ? (C extends Change ? Omit<C, 'id' | 'who'> : never) : never;
const VIEWS: Record<View, string> = { village: 'Village', quilt: 'Quilt', tree: 'Giant tree', sky: 'Star sky' };
const LOOK_NAMES: Record<keyof Looks, string> = {
  skin: 'Skin tone',
  hair: 'Hair',
  tint: 'Hair colour',
  hat: 'Hat',
  sweater: 'Sweater',
  pet: 'Companion',
};

const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
const board = $<SVGSVGElement>('board');
const scene = $<SVGSVGElement>('scene');

const narrow = matchMedia('(max-width: 760px)');
const sideways = matchMedia('(orientation: landscape) and (max-height: 500px)');
/** Phones held upright get tall pictures, so nothing scrolls sideways. */
const upright = () => narrow.matches && !sideways.matches;
let view: View = 'village';
let full = false;
let sheet = false; // in full screen, the buttons float over the picture
/** A full-screen village on an upright phone is drawn sideways, so it is big even when the phone's rotation is locked. */
const spun = () => full && view === 'village' && upright();
const isTall = () => upright() && !spun();

let s: State = replay(store.changes());
let look: Looks = { skin: '#e0ac84', hair: 'short', tint: '#7c4a2a', hat: 'santa', sweater: '#c4262e', pet: 'cat' };
let editing = false;
let sure = false;
let selected: string | null = null; // village thing being decorated
let seen: string | null = null; // ornament being read
let thing: Thing = 'tree';
let ornament: { shape: Shape; paint: Ink } = { shape: 'ball', paint: '#ffd267' };
let square: { cloth: Ink; motif: Motif; ink: Ink } | null = null;
let line: number[] = [];
const typed: Record<string, string> = { name: '', wish: '', memory: '', starname: '' };

// The phone's own speech recognition: free, but the browser may send the sound to Google or Apple to turn it into text.
type Listener = {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
};
type SpeechWindow = { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };
const Speech = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
let hearing: { id: string; ear: Listener } | null = null;

const mine = () => s.people.find((p) => p.id === store.me);
const say = (text: string) => ($('status').textContent = text);

let timer = 0;
/** Tries a change on your own screen, then queues it for everyone. */
function act(step: Step, done: string): boolean {
  if (!store.me) store.setMe(crypto.randomUUID());
  let change: Change;
  try {
    change = clean({ ...step, id: crypto.randomUUID(), who: store.me });
    apply(s, change);
  } catch (error) {
    say((error as Error).message);
    return false;
  }
  store.add(change);
  say(done);
  draw(change.id);
  // A short pause lets several taps travel together.
  clearTimeout(timer);
  timer = window.setTimeout(sync, 4000);
  return true;
}

async function sync(): Promise<void> {
  await store.send();
  await store.hear();
  update(await store.refresh());
}
/** Redraws after news from the family. */
function update(lost = 0): void {
  const before = s.diary.length;
  const was = JSON.stringify(s);
  s = replay(store.changes());
  if (lost) say('One of your changes clashed with someone else, so it was left out.');
  else if (s.diary.length > before) say(`${s.diary[0]}.`);
  // Rebuilding a field someone is typing in upsets phone keyboards, so leave the panel alone then.
  if (JSON.stringify(s) !== was) draw(null, document.activeElement instanceof HTMLInputElement);
  else drawSaving();
}

const tool = (id: string, name: Icon, label: string, extra = '') =>
  `<button type="button" id="${id}" class="icon" aria-label="${label}" title="${label}" ${extra}>${icon(name)}</button>`;
function choice(group: string, value: string, label: string, on: boolean): string {
  const swatch = value.startsWith('#');
  return `<button type="button" id="${group}-${value.replace('#', '')}" data-${group}="${value}" aria-pressed="${on}" aria-label="${label}" title="${label}" ${swatch ? `class="dot" style="background:${value}"` : 'class="pic"'}>${swatch ? '' : (picture(group, value, look) ?? label) + (group === 'thing' ? `<span>${label}</span>` : '')}</button>`;
}
const choices = (title: string, group: string, options: object, current: string) =>
  `<fieldset><legend>${title}</legend><div class="row">${Object.entries(options)
    .map(([v, l]) => choice(group, v, l as string, v === current))
    .join('')}</div></fieldset>`;
const field = (id: string, label: string, max: number) =>
  `<label for="${id}"><b>${label}</b></label><div class="say"><input type="text" id="${id}" maxlength="${max}" autocomplete="off" enterkeyhint="done" value="${esc(typed[id] ?? '')}">${Speech ? tool(`mic-${id}`, 'mic', 'Speak instead of typing', `data-mic="${id}" aria-pressed="${hearing?.id === id}"`) : ''}</div>`;

function characterPanel(): string {
  const others = editing ? [] : s.people.filter((p) => store.live || !p.id.startsWith('sample-'));
  return `<h2>${editing ? 'Change your look' : 'Make your character'}</h2>
    <div class="maker"><svg viewBox="-48 -108 104 118" role="img" aria-label="Your character">${person(look)}</svg>
    <form id="form">${field('name', 'Nickname', 16)}
    ${(Object.keys(LOOKS) as (keyof Looks)[]).map((k) => choices(LOOK_NAMES[k], `look-${k}`, LOOKS[k], look[k])).join('')}
    <div class="row"><button class="go" id="enter">${editing ? 'Save my look' : 'Enter the village'}</button>${editing ? '<button type="button" id="cancel">Cancel</button>' : ''}</div></form></div>
    ${others.length ? `<h2>Already made one?</h2><p>Pick yourself to carry on, for example on a new phone.</p><div class="row">${others.map((p) => `<button id="iam-${p.id}" data-iam="${p.id}">${esc(p.name)}</button>`).join('')}</div>` : ''}`;
}

const PANELS: Record<View, () => string> = {
  village() {
    const item = s.items.find((i) => i.id === selected);
    if (item)
      return `<h2>${esc(nameOf(s, item.by))}'s ${THINGS[item.thing].toLowerCase()}</h2>${item.text ? `<p>“${esc(item.text)}”</p>` : ''}
        <p>${item.adds.length ? item.adds.map((a) => `${ADDS[a.add]} by ${esc(nameOf(s, a.by))}`).join(', ') : 'Nobody has decorated this yet.'}</p>
        <div class="row">${Object.entries(ADDS)
          .map(
            ([k, l]) =>
              `<button id="deco-${k}" class="pic" data-deco="${k}" aria-label="Add ${l.toLowerCase()}" title="Add ${l.toLowerCase()}" ${item.adds.some((a) => a.add === k) ? 'disabled' : ''}>${picture('deco', k, look)}<span>${l}</span></button>`,
          )
          .join('')}<button id="done">Done</button></div>`;
    const lake = lakeOpen(s) ? `<div class="row"><button class="go" id="skate">${skates(s, mine()!) ? 'Leave the lake' : 'Go skating'}</button></div>` : '';
    return `${lake}<h2>Add something</h2><p>Pick one, then tap the snow. Tap a thing to decorate it.</p>
      <div class="row">${Object.entries(THINGS)
        .map(([k, l]) => choice('thing', k, l, thing === k))
        .join('')}</div>
      ${thing === 'wish' ? field('wish', 'Your wish', 60) : ''}
      <div class="row"><button id="auto">Place it for me</button><button id="undo">Undo mine</button></div>`;
  },
  quilt() {
    const q = square ?? mine()!.square;
    return `<h2>Sew your square</h2><div class="maker"><svg viewBox="0 0 230 230" role="img" aria-label="Your square">${patch({ ...mine()!, square: q }, 0, 0, true)}</svg><div>${choices('Cloth', 'cloth', INKS, q.cloth)}${choices('Shape', 'motif', MOTIFS, q.motif)}${choices('Shape colour', 'ink', INKS, q.ink)}
      <div class="row"><button class="go" id="sew" ${square ? '' : 'disabled'}>Sew it in</button></div></div></div>`;
  },
  tree() {
    const o = s.ornaments.find((x) => x.id === seen);
    return `${o ? `<h2>${esc(nameOf(s, o.by))}'s memory</h2><p>“${esc(o.text)}”</p>` : ''}<h2>Make an ornament</h2><p>Write a memory, then tap the tree. Tap any ornament to read it.</p>
      ${choices('Shape', 'shape', SHAPES, ornament.shape)}${choices('Colour', 'paint', INKS, ornament.paint)}${field('memory', 'A family memory', 60)}
      <div class="row"><button id="hang">Hang it for me</button><button id="undo">Undo mine</button></div>`;
  },
  sky: () => `<h2>Draw a constellation</h2><p>Tap stars one by one to join them, then give your shape a name. <span class="mine" style="background:${glow(s, store.me)}">Your colour</span></p>${field('starname', 'Its name', 24)}
    <div class="row"><button id="keep">Keep it in the sky</button><button id="clear">Clear my line</button><button id="undo">Undo mine</button></div>`,
};

function panel(): string {
  if (!mine() || editing) return characterPanel();
  if (full) return PANELS[view]();
  const everyone = s.people.filter((p) => p.id.startsWith('sample-')).length >= 6;
  return (
    PANELS[view]() +
    (store.live
      ? ''
      : `<h2>See it grow</h2><p>Practice mode: sample visitors stand in for your family.</p><div class="row"><button class="go" id="visit" ${everyone ? 'disabled' : ''}>${everyone ? 'Everyone is here' : 'Next family member visits'}</button></div>`) +
    `<h2>You</h2><div class="row"><button id="edit">Change my look</button></div>`
  );
}

function drawSaving(): void {
  $('saving').textContent =
    store.problem || (!store.live ? 'Practice mode, saved only in this browser' : store.unsent() ? 'Saving...' : 'Everything is saved');
}

function draw(fresh: string | null = null, keepPanel = false): void {
  const n = s.people.length;
  const focused = document.activeElement;
  const caret = focused instanceof HTMLInputElement ? focused.selectionStart : null;

  scene.toggleAttribute('hidden', view !== 'village');
  board.toggleAttribute('hidden', view === 'village');
  const tall = isTall();
  const item = s.items.find((i) => i.id === selected);
  // The buttons go to the side the chosen thing is not on.
  const on = { tall, full, sheet: full && sheet, spun: spun(), flip: view === 'village' && !!item && item.x > 600 };
  document.body.className = [view, ...Object.entries(on).flatMap(([name, yes]) => (yes ? name : []))].join(' ');
  const show = (id: string, name: Icon, label: string) => {
    $(id).innerHTML = icon(name);
    $(id).title = label;
    $(id).setAttribute('aria-label', label);
  };
  show('grow', full ? 'close' : 'grow', full ? 'Close full screen' : 'Full screen');
  show('add', 'add', 'Add something');
  if (sheet) $('add').textContent = 'Hide';
  $('add').setAttribute('aria-expanded', String(sheet));
  scene.setAttribute('preserveAspectRatio', full ? 'xMidYMid meet' : 'xMidYMax slice');
  scene.setAttribute('class', STEPS.map((step, i) => (n >= step ? `s${i + 1}` : '')).join(' ') + (tall ? ' tall' : ''));
  scene.setAttribute('viewBox', tall ? '0 0 600 590' : '0 0 1200 560');
  $('live').innerHTML = villagePicture(s, selected, fresh, tall);
  const me = mine();
  const preview = square && me ? { ...s, people: s.people.map((p) => (p === me ? { ...p, square: square! } : p)) } : s;
  if (view !== 'village') {
    const [box, markup] =
      view === 'quilt' ? quiltPicture(preview, tall) : view === 'tree' ? treePicture(s, seen, tall) : skyPicture(s, line, tall, store.me);
    board.setAttribute('viewBox', box);
    board.innerHTML = markup;
  }
  board.setAttribute('aria-label', VIEWS[view]);

  $('nav').innerHTML = Object.entries(VIEWS)
    .map(
      ([k, l]) =>
        `<a id="nav-${k}" href="#${k}" aria-label="${l}" ${k === view ? 'aria-current="page"' : ''}>${icon(k as Icon)}<span>${l}</span></a>`,
    )
    .join('');
  $('count').textContent = n ? `${n} ${n === 1 ? 'person is' : 'people are'} here` : 'Four pictures, waiting for a family';
  if (!keepPanel) $('panel').innerHTML = panel();
  $('moments').innerHTML = MOMENTS[view]
    .map(([at, title, when]) => `<li class="${n >= at ? 'on' : ''}"><b>${title}</b>${when}</li>`)
    .join('');
  $('diary').innerHTML =
    s.diary
      .slice(0, 6)
      .map((t) => `<li>${esc(t)}</li>`)
      .join('') || '<li>Nothing yet. Your arrival is the first line.</li>';
  $('reset').textContent = sure ? 'Tap again to clear everything' : 'Start over';
  $('reset').toggleAttribute('hidden', store.live);
  drawSaving();

  const again = focused?.id ? $(focused.id) : null;
  if (again && again !== document.activeElement) {
    again.focus({ preventScroll: true });
    if (again instanceof HTMLInputElement) again.setSelectionRange(caret, caret);
  }
}

/** Real full screen where the browser has it. Browsers want a tap for this, and iPhones lack it, so the page also covers itself. */
function fillScreen(): void {
  const turn = screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> };
  document.documentElement
    .requestFullscreen?.()
    .then(() => {
      if (!full) return document.exitFullscreen();
      // Already sideways: leave the rotation free, so turning back closes it.
      if (view === 'village' && !sideways.matches && matchMedia('(pointer: coarse)').matches) return turn.lock?.('landscape');
    })
    .catch(() => {});
}
function grow(on: boolean): void {
  if (full === on) return;
  full = on;
  sheet = false;
  selected = null;
  draw();
  if (on) fillScreen();
  else if (document.fullscreenElement) void document.exitFullscreen();
}
/** In full screen, the words are done, so uncover the picture. */
function ready(id: string): void {
  const text = typed[id]?.trim();
  if (!full || !text || (id !== 'wish' && id !== 'memory')) return draw();
  say(`“${text}” Now tap the ${id === 'wish' ? 'snow' : 'tree'}.`);
  showSheet(false);
}
function listen(id: string): void {
  if (hearing) return hearing.ear.stop();
  const ear = new Speech!();
  let failed = false;
  ear.lang = navigator.language;
  ear.interimResults = true;
  ear.onresult = ({ results }) => {
    const input = $<HTMLInputElement>(id);
    const text = Array.from(results, (r) => r[0]!.transcript).join('');
    typed[id] = text.trim().slice(0, input?.maxLength ?? 60);
    if (input) input.value = typed[id]!;
  };
  ear.onerror = ({ error }) => {
    failed = true;
    say(error === 'not-allowed' ? 'Allow the microphone to speak, or type instead.' : 'I did not catch that. Try again, or type.');
  };
  ear.onend = () => {
    hearing = null;
    if (failed) draw();
    else ready(id);
  };
  hearing = { id, ear };
  say('Listening...');
  ear.start();
  draw();
}
function showSheet(on: boolean): void {
  sheet = on;
  draw();
}

function place(x: number, y: number): void {
  if (act({ kind: 'place', thing, x, y, text: typed.wish ?? '' }, 'Added. Tap anything in the village to decorate it.')) {
    if (thing === 'wish') typed.wish = '';
    selected = null;
    showSheet(false);
  } else if (thing === 'wish' && !typed.wish?.trim()) {
    showSheet(true);
    if (!full) $('wish')?.focus();
  }
}
function placeForMe(): void {
  let x = 0;
  let y = 0;
  const free = () => {
    try {
      apply(structuredClone(s), { id: 'test', who: store.me, kind: 'place', thing: 'tree', x, y, text: '' });
    } catch {
      return false;
    }
    return !s.items.some((i) => Math.hypot(i.x - x, i.y - y) < 60);
  };
  for (let tries = 0; tries < 200; tries++) {
    x = Math.round(40 + Math.random() * 1120);
    y = Math.round(330 + Math.random() * 200);
    if (free()) break;
  }
  place(x, y);
}
function hang(x: number, y: number): void {
  if (act({ kind: 'hang', x, y, ...ornament, text: typed.memory ?? '' }, 'Your ornament is on the tree.')) {
    typed.memory = '';
    seen = null;
    showSheet(false);
  } else if (!typed.memory?.trim()) {
    showSheet(true);
    if (!full) $('memory')?.focus();
  }
}
function undo(): void {
  const list =
    view === 'tree'
      ? s.ornaments
      : view === 'sky'
        ? s.sky
        : s.items.filter((i) => !i.id.startsWith('home-') && i.adds.every((a) => a.by === store.me));
  const last = list.filter((o) => o.by === store.me).at(-1);
  if (!last) return void say('Nothing to undo. Things others decorated stay.');
  selected = seen = null;
  act({ kind: 'undo', on: last.id }, 'Took back your last one.');
}
function visit(): void {
  const list = nextVisit(s, store.me);
  store.add(...list);
  s = replay(store.changes());
  say(`${s.people.at(-1)?.name} visited and added to all four pictures.`);
  draw();
}

/** Saves the picture on screen as a PNG file. */
async function download(): Promise<void> {
  const copy = (view === 'village' ? scene : board).cloneNode(true) as SVGSVGElement;
  copy.removeAttribute('id');
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const box = copy.viewBox.baseVal;
  const zoom = 2400 / Math.max(box.width, box.height);
  const [width, height] = [Math.round(box.width * zoom), Math.round(box.height * zoom)];
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  // An SVG file cannot see the page's stylesheet or shared colours, so carry them along.
  const css = [...document.styleSheets]
    .filter((sheet) => sheet.href?.startsWith(location.origin))
    .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
    .join('');
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = css + '*{animation:none!important;transition:none!important}';
  copy.prepend($<SVGDefsElement>('shared').cloneNode(true), style);
  const image = new Image();
  image.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  try {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    if (!blob) throw new Error('No picture');
    const picture = new File([blob], `family-${view}.png`, { type: 'image/png' });
    // Phones have no handy downloads folder: open the share sheet, which can save to Photos or send it.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [picture] })) {
      try {
        return await navigator.share({ files: [picture] });
      } catch (error) {
        if ((error as Error).name === 'AbortError') return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = picture.name;
    link.click();
    say('Picture saved to your downloads.');
  } catch {
    say('This browser could not save the picture. A screenshot works too.');
  }
}

const BUTTONS: Record<string, () => void> = {
  auto: placeForMe,
  undo,
  visit,
  download: () => void download(),
  hang: () => {
    const y = 140 + Math.random() * 330;
    hang(600 + (Math.random() - 0.5) * (y - 60) * 0.8, y);
  },
  grow: () => grow(!full),
  add: () => {
    selected = null;
    showSheet(!sheet);
  },
  done: () => {
    selected = null;
    showSheet(false);
  },
  clear: () => {
    line = [];
    draw();
  },
  cancel: () => {
    editing = false;
    draw();
  },
  edit: () => {
    const { skin, hair, tint, hat, sweater, pet, name } = mine()!;
    look = { skin, hair, tint, hat, sweater, pet };
    typed.name = name;
    editing = true;
    draw();
  },
  skate: () => {
    const ice = !skates(s, mine()!);
    if (act({ kind: 'skate', ice }, ice ? 'You are skating on the lake.' : 'You are back on the snow.')) showSheet(false);
  },
  sew: () => {
    const q = square;
    if (q && act({ kind: 'square', ...q }, 'Your square is in the quilt.')) {
      square = null;
      draw();
    }
  },
  keep: () => {
    if (act({ kind: 'draw', pts: line, name: typed.starname ?? '' }, 'It is in the sky now.')) {
      line = [];
      typed.starname = '';
      draw();
    }
  },
};

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const d = button.dataset;
  if (button.id === 'reset') {
    if (sure) {
      store.clearPractice();
      s = replay([]);
      selected = seen = square = null;
      line = [];
      say('A fresh snowfall.');
    }
    sure = !sure;
    return draw();
  }
  sure = false;
  const run = BUTTONS[button.id];
  if (run) return run();
  if (d.mic) return listen(d.mic);
  const part = (Object.keys(LOOKS) as (keyof Looks)[]).find((k) => button.id.startsWith(`look-${k}-`));
  if (part) look = { ...look, [part]: button.getAttribute(`data-look-${part}`) };
  else if (d.thing) {
    thing = d.thing as Thing;
    sheet = thing === 'wish';
    if (full && !sheet) say('Now tap the snow.');
  } else if (d.deco) return void act({ kind: 'deco', on: selected!, add: d.deco as Add }, 'Decorated.');
  else if (d.cloth || d.motif || d.ink)
    square = { ...(square ?? mine()!.square), ...(d as Partial<{ cloth: Ink; motif: Motif; ink: Ink }>) };
  else if (d.shape) ornament.shape = d.shape as Shape;
  else if (d.paint) ornament.paint = d.paint as Ink;
  else if (d.iam) {
    store.setMe(d.iam);
    say('Welcome back.');
  } else return;
  draw();
});
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id in typed) typed[input.id] = input.value;
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!editing && s.people.length >= MAX_PEOPLE) return void say('The village is full.');
  const name = typed.name ?? '';
  if (
    !act(
      { kind: 'join', name, ...look },
      editing ? 'New look saved.' : `Welcome, ${name.trim()}. Your house just lit up. Try the other pictures too.`,
    )
  )
    return $('name').focus();
  editing = false;
  draw();
  document.querySelector('.stage')!.scrollIntoView();
});

/** Taps, and Enter or Space, on the pictures. */
function touch(event: MouseEvent | KeyboardEvent): void {
  if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
  const target = event.target as Element;
  const svg = view === 'village' ? scene : board;
  const p = event instanceof MouseEvent ? new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse()) : null;
  let hit = target.closest<SVGElement>('[data-item],[data-orn],[data-star]');
  // Stars are small under a finger, so a tap picks the nearest one. A keyboard "click" has no position.
  if (view === 'sky' && p && event.detail) {
    const far = STARS.map((_, i) => {
      const [x, y] = starAt(i, isTall());
      return Math.hypot(x - p.x, y - p.y);
    });
    const near = Math.min(...far);
    hit = near < 60 ? $<SVGElement>(`star-${far.indexOf(near)}`) : null;
  }
  if (hit) {
    event.preventDefault();
    if (hit.dataset.orn) seen = hit.dataset.orn;
    else if (!mine()) return void say('Make your character first.');
    else if (hit.dataset.item) {
      selected = hit.dataset.item;
      sheet = true;
    } else if (line.at(-1) !== Number(hit.dataset.star) && line.length < 40) line.push(Number(hit.dataset.star));
    const o = s.ornaments.find((x) => x.id === seen);
    say(
      hit.dataset.orn && o ? `${nameOf(s, o.by)}: “${o.text}”` : hit.dataset.item ? 'Pick a decoration.' : `${line.length} in your line.`,
    );
    return draw();
  }
  if (!p) return;
  if (view === 'village') {
    const [x, y] = isTall() ? fromTall(p.x, p.y) : [p.x, p.y];
    place(Math.max(0, Math.min(1200, x)), Math.max(0, Math.min(560, y)));
  } else if (target.closest('.hang')) hang(p.x, p.y);
}
for (const svg of [scene, board]) {
  svg.addEventListener('click', touch);
  svg.addEventListener('keydown', touch);
}

function route(): void {
  const wanted = location.hash.slice(1);
  view = wanted in VIEWS ? (wanted as View) : 'village';
  square = null;
  say('');
  draw();
}

for (const [id, art] of Object.entries(scenery())) $(id).innerHTML = art;
addEventListener('hashchange', route);
narrow.addEventListener('change', () => draw());
sideways.addEventListener('change', () => {
  draw();
  // Turning the phone is enough to get the big village. An open keyboard also makes the screen "sideways", so ignore that.
  if (!matchMedia('(pointer: coarse)').matches || document.activeElement instanceof HTMLInputElement) return;
  if (!sideways.matches) grow(false);
  else if (view === 'village' && mine() && !editing) grow(true);
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) grow(false);
});
// Turning the phone opens the big village without a tap, so the next tap finishes the job.
document.addEventListener(
  'click',
  (event) => {
    const target = event.target as Element;
    if (full && !document.fullscreenElement && !target.closest('#grow, input')) fillScreen();
  },
  true,
);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') grow(false);
  const input = event.target;
  if (event.key === 'Enter' && input instanceof HTMLInputElement && !input.form) {
    input.blur();
    ready(input.id);
  }
});
route();
if (store.live) {
  void sync();
  setInterval(() => {
    if (document.visibilityState === 'visible') void sync();
  }, 60_000);
  setInterval(async () => {
    if (document.visibilityState === 'visible' && (await store.hear())) update();
  }, 5000);
  document.addEventListener('visibilitychange', () => void (document.visibilityState === 'hidden' ? store.send() : sync()));
}
