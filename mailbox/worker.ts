// The mailbox: pages drop changes here and hear each other's; the GitHub Action moves them into data/events.json.
// It only carries text. All checking happens in src/rules.ts, in every page and in the Action.
import { DurableObject } from 'cloudflare:workers';

const HEADERS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
const KEEP = 2 * 24 * 60 * 60_000; // two days, plenty of time for the Action
const MAX_WAITING = 5000;

export class Mailbox extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mail (n INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, body TEXT)');
  }
  put(body: string): boolean {
    const sql = this.ctx.storage.sql;
    sql.exec('DELETE FROM mail WHERE at < ?', Date.now() - KEEP);
    if (sql.exec('SELECT count(*) AS c FROM mail').one().c >= MAX_WAITING) return false;
    sql.exec('INSERT INTO mail (at, body) VALUES (?, ?)', Date.now(), body);
    return true;
  }
  after(n: number) {
    return this.ctx.storage.sql.exec('SELECT n, body FROM mail WHERE n > ? ORDER BY n', n).toArray();
  }
}

export default {
  async fetch(request: Request, env): Promise<Response> {
    const box = env.MAILBOX.getByName('family');
    if (request.method === 'GET')
      return Response.json(await box.after(Number(new URL(request.url).searchParams.get('after')) || 0), { headers: HEADERS });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: HEADERS });
    const body = await request.text();
    if (body.length > 20_000) return new Response(null, { status: 413, headers: HEADERS });
    return new Response(null, { status: (await box.put(body)) ? 204 : 507, headers: HEADERS });
  },
};
