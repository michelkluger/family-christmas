// Where the changes live. On GitHub Pages: read from main, send as an issue, and an Action merges it.
// Anywhere else (your own computer): practice mode, kept in this browser only.
import type { Change, Data } from './rules.ts';

// shortcut: works on <owner>.github.io addresses only, set these by hand if you add a custom domain
export const live = location.hostname.endsWith('.github.io');
const owner = location.hostname.split('.')[0];
const repo = `${owner}/${location.pathname.split('/')[1] || location.hostname}`;
const API = `https://api.github.com/repos/${repo}`;
const RAW = `https://raw.githubusercontent.com/${repo}/main/data/events.json`;
const RESEND_AFTER = 30 * 60_000;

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
let key = load('key', '');
let data = load<Data>('data', { events: [], rejected: [] });
let waiting = load<Waiting[]>('waiting', []);
let busy = false;
export let me = load('me', '');
export let problem = '';

// The family link ends in #key=... Remember the key, then take it out of the address bar.
if (live && location.hash.startsWith('#key=')) {
  key = decodeURIComponent(location.hash.slice(5));
  save('key', key);
  history.replaceState(null, '', location.pathname);
}

export const canAdd = () => !live || key !== '';
export const waitingCount = () => waiting.length;
export const changes = (): Change[] => [...data.events, ...waiting.map((w) => w.change)];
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

/** Sends everything not sent yet as one issue. Sending twice is harmless: ids are merged once. */
export async function send(): Promise<void> {
  if (!live || !key || busy) return;
  const batch = waiting.filter((w) => Date.now() - w.sentAt > RESEND_AFTER).slice(0, 50);
  if (!batch.length) return;
  busy = true;
  try {
    const answer = await fetch(`${API}/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json' },
      body: JSON.stringify({ title: 'art: family changes', body: JSON.stringify(batch.map((w) => w.change)) }),
      keepalive: true,
    });
    if (!answer.ok) throw new Error(String(answer.status));
    for (const w of batch) w.sentAt = Date.now();
    save('waiting', waiting);
    problem = '';
  } catch {
    problem = 'Could not save yet. Your art is kept here and will be sent again.';
  } finally {
    busy = false;
  }
}

/** Reads the newest picture from main. Returns how many of your changes were turned down. */
export async function refresh(): Promise<number> {
  if (!live) return 0;
  try {
    const answer = key
      ? await fetch(`${API}/contents/data/events.json?ref=main`, {
          cache: 'no-cache',
          headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github.raw+json' },
        })
      : await fetch(RAW, { cache: 'no-cache' });
    if (answer.status === 401 && key) {
      key = '';
      save('key', key);
      await refresh();
      problem = 'The family link has stopped working. Ask for a new one.';
      return 0;
    }
    if (!answer.ok) throw new Error(String(answer.status));
    data = (await answer.json()) as Data;
    save('data', data);
    const merged = new Set(data.events.map((e) => e.id));
    const refused = new Set(data.rejected);
    const lost = waiting.filter((w) => refused.has(w.change.id)).length;
    waiting = waiting.filter((w) => !merged.has(w.change.id) && !refused.has(w.change.id));
    save('waiting', waiting);
    if (!waiting.some((w) => !w.sentAt)) problem = '';
    return lost;
  } catch {
    problem = 'Could not reach GitHub. Trying again soon.';
    return 0;
  }
}
