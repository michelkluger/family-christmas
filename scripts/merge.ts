// Run by .github/workflows/merge.yml: moves changes from the mailbox into data/events.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { MAILBOX, merge, type Data } from '../src/rules.ts';

const FILE = 'data/events.json';
const answer = await fetch(MAILBOX);
if (!answer.ok) throw new Error('The mailbox answered ' + answer.status);
const messages = ((await answer.json()) as { body: string }[]).map((mail) => mail.body);

const before = JSON.parse(readFileSync(FILE, 'utf8')) as Data;
const after = merge(before, messages);
const lines = (list: unknown[]) => (list.length ? '[\n' + list.map((x) => JSON.stringify(x)).join(',\n') + '\n]' : '[]');
writeFileSync(FILE, '{"events": ' + lines(after.events) + ',\n"rejected": ' + lines(after.rejected) + '}\n');
console.log(
  messages.length +
    ' messages, ' +
    (after.events.length - before.events.length) +
    ' new changes, ' +
    (after.rejected.length - before.rejected.length) +
    ' turned down',
);
