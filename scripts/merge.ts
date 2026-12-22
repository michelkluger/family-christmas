// Run by .github/workflows/merge.yml: puts waiting issues into data/events.json.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { merge, type Data } from '../src/rules.ts';

const FILE = 'data/events.json';
const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_OUTPUT } = process.env;

// Reads every waiting issue, not only the one that started this run, because GitHub drops queued runs.
const answer = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/issues?state=open&sort=created&direction=asc&per_page=100`, {
  headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' },
});
if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
type Issue = { number: number; title: string; body: string | null; author_association: string; pull_request?: object };
// The family key acts as the owner, so strangers' issues never get in.
const issues = ((await answer.json()) as Issue[]).filter(
  (i) => i.title.startsWith('art:') && i.author_association === 'OWNER' && !i.pull_request,
);

const before = JSON.parse(readFileSync(FILE, 'utf8')) as Data;
const after = merge(
  before,
  issues.map((i) => i.body ?? ''),
);
const lines = (list: unknown[]) => (list.length ? '[\n' + list.map((x) => JSON.stringify(x)).join(',\n') + '\n]' : '[]');
writeFileSync(FILE, `{"events": ${lines(after.events)},\n"rejected": ${lines(after.rejected)}}\n`);
if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `issues=${issues.map((i) => i.number).join(' ')}\n`);
console.log(
  `${issues.length} issues, ${after.events.length - before.events.length} new changes, ${after.rejected.length - before.rejected.length} turned down`,
);
