// Where the changes live. Online: dropped in a public mailbox that every open page listens to, then merged into main by an Action.
// On your own computer: practice mode, kept in this browser only.
import { MAILBOX, clean, type Change, type Data } from './rules.ts';

// shortcut: works on <owner>.github.io addresses only, set these by hand if you add a custom domain
export const live = location.hostname.endsWith('.github.io');
const repo = `${location.hostname.split('.')[0]}/${location.pathname.split('/')[1] || location.hostname}`;
const MERGED = `https://raw.githubusercontent.com/${repo}/main/data/events.json`;
// The mailbox forgets after two days, so anything still not merged by then is sent again.
const RESEND_AFTER = 3 * 60 * 60_000;
const MAX_BATCH = 20;

function load<T>(name: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(`family-art:${repo}:${name}`) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(name: string, value: unknown): void {
  try {
    localStorage.setItem(`family-art:${repo}:${name}`, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the page still works until it is closed.
  }
}

interface Waiting {
  change: Change;
  sentAt: number;
}
let data = load<Data>('data', { events: [], rejected: [] });
let waiting = load<Waiting[]>('waiting', []);
const heard = new Map<string, Change>(); // from the mailbox, maybe not merged yet
let busy = false;
export let me = load('me', '');
export let problem = '';

export const unsent = () => waiting.some((w) => !w.sentAt);
export function changes(): Change[] {
  const skip = new Set(data.rejected);
  return [...data.events, ...heard.values(), ...waiting.map((w) => w.change)].filter((c) => !skip.has(c.id) && skip.add(c.id));
}
export function setMe(id: string): void {
  me = id;
  save('me', id);
}

export function add(...list: Change[]): void {
  if (live) {
    waiting.push(...list.map((change) => ({ change, sentAt: 0 })));
    save('waiting', waiting);
  } else {
    data.events.push(...list);
    save('data', data);
  }
}

export function clearPractice(): void {
  if (live) return;
  data = { events: [], rejected: [] };
  save('data', data);
  setMe('');
}

/** Sends everything not sent yet. Sending twice is harmless: ids are merged once. */
export async function send(): Promise<void> {
  if (!live || busy) return;
  busy = true;
  try {
    for (;;) {
      const batch = waiting.filter((w) => Date.now() - w.sentAt > RESEND_AFTER).slice(0, MAX_BATCH);
      if (!batch.length) break;
      const body = JSON.stringify(batch.map((w) => w.change));
      const answer = await fetch(MAILBOX, { method: 'POST', body, keepalive: true });
      if (!answer.ok) throw new Error(String(answer.status));
      for (const w of batch) w.sentAt = Date.now();
      save('waiting', waiting);
    }
    problem = '';
  } catch {
    problem = 'Could not send yet. Your art is kept here and will be sent again.';
  } finally {
    busy = false;
  }
}

let last = 0;
/** Collects what everyone dropped in the mailbox since the last look. Returns whether there was anything. */
export async function hear(): Promise<boolean> {
  if (!live) return false;
  let mail: { n: number; body: string }[];
  try {
    const answer = await fetch(`${MAILBOX}?after=${last}`);
    if (!answer.ok) return false;
    mail = (await answer.json()) as typeof mail;
  } catch {
    return false; // offline for a moment; the next look is seconds away
  }
  for (const { n, body } of mail) {
    last = n;
    try {
      for (const raw of JSON.parse(body) as unknown[]) {
        const change = clean(raw);
        heard.set(change.id, change);
      }
    } catch {
      // Not from this game, so skip it.
    }
  }
  return mail.length > 0;
}

/** Reads the merged picture from main. Returns how many of your changes were turned down. */
export async function refresh(): Promise<number> {
  if (!live) return 0;
  try {
    const answer = await fetch(MERGED, { cache: 'no-cache' });
    if (!answer.ok) throw new Error(String(answer.status));
    data = (await answer.json()) as Data;
    save('data', data);
    const merged = new Set(data.events.map((e) => e.id));
    const refused = new Set(data.rejected);
    const lost = waiting.filter((w) => refused.has(w.change.id)).length;
    waiting = waiting.filter((w) => !merged.has(w.change.id) && !refused.has(w.change.id));
    save('waiting', waiting);
    return lost;
  } catch {
    return 0; // the last copy is still on screen, and the next try is a minute away
  }
}
